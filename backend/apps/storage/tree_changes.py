"""Creating, moving and archiving storage locations.

These functions keep ``path`` and ``depth`` correct for the node and
everything inside it. Permission checks happen in the views before these
are called.
"""

from django.db import transaction
from django.db.models import F, Value
from django.db.models.functions import Concat, Substr
from django.utils import timezone

from apps.core.errors import LabBuddyError
from apps.core.short_ids import new_unique_short_id
from apps.history.recording import record_event
from apps.storage.models import CONTAINER_KINDS, StorageKind, StorageNode

MAXIMUM_DEPTH = 12
MAXIMUM_GRID_SIZE = 30


def check_grid_size(kind, rows, columns):
    if kind != StorageKind.BOX:
        return
    if not rows or not columns:
        raise LabBuddyError("A box needs a number of rows and columns.", code="grid_size_missing")
    if rows > MAXIMUM_GRID_SIZE or columns > MAXIMUM_GRID_SIZE:
        raise LabBuddyError(
            f"Boxes can be at most {MAXIMUM_GRID_SIZE}×{MAXIMUM_GRID_SIZE}.", code="grid_too_big"
        )


def check_parent_can_hold_children(parent):
    if parent is not None and parent.kind in CONTAINER_KINDS:
        raise LabBuddyError(
            "Boxes and pouches can't contain other storage.", code="container_inside_container"
        )
    if parent is not None and parent.depth + 1 >= MAXIMUM_DEPTH:
        raise LabBuddyError("That is nested too deeply.", code="too_deep")


@transaction.atomic
def create_storage_node(*, lab, actor, parent=None, visible_groups=(), **node_fields):
    check_parent_can_hold_children(parent)
    check_grid_size(node_fields.get("kind"), node_fields.get("rows"), node_fields.get("columns"))

    if parent is not None:
        # New storage starts with the same privacy and owning group as its parent.
        node_fields.setdefault("visibility", parent.visibility)
        node_fields.setdefault("owner_group", parent.owner_group)

    node = StorageNode(
        lab=lab,
        parent=parent,
        short_id=new_unique_short_id(StorageNode),
        owner=actor,
        created_by=actor,
        path="",
        **node_fields,
    )
    node.save()
    node.path = f"{parent.path if parent else '/'}{node.pk}/"
    node.depth = parent.depth + 1 if parent else 0
    node.save(update_fields=["path", "depth"])

    groups_to_show = list(visible_groups) or (list(parent.visible_groups.all()) if parent else [])
    node.visible_groups.set(groups_to_show)

    record_event(
        lab=lab,
        actor=actor,
        kind="storage.created",
        storage_node=node,
        summary=f"Created {node.get_kind_display().lower()} “{node.name}”",
    )
    return node


@transaction.atomic
def move_storage_node(*, node, new_parent, actor):
    if new_parent is not None and new_parent.path.startswith(node.path):
        raise LabBuddyError("A location can't be moved inside itself.", code="move_into_itself")
    check_parent_can_hold_children(new_parent)

    old_path = node.path
    new_path = f"{new_parent.path if new_parent else '/'}{node.pk}/"
    depth_change = (new_parent.depth + 1 if new_parent else 0) - node.depth

    # Rewrite the start of the path for this node and everything inside it.
    StorageNode.objects.filter(lab=node.lab, path__startswith=old_path).update(
        path=Concat(Value(new_path), Substr("path", len(old_path) + 1)),
        depth=F("depth") + depth_change,
    )
    StorageNode.objects.filter(pk=node.pk).update(parent=new_parent)
    node.refresh_from_db()

    record_event(
        lab=node.lab,
        actor=actor,
        kind="storage.moved",
        storage_node=node,
        summary=f"Moved “{node.name}” to {new_parent.name if new_parent else 'the top level'}",
        details={"old_path": old_path, "new_path": new_path},
    )
    return node


@transaction.atomic
def archive_storage_node(*, node, actor):
    from apps.items.models import Item

    has_items = Item.objects.filter(
        storage_node__path__startswith=node.path, deleted_at__isnull=True, status__in=Item.STATUSES_IN_STORAGE
    ).exists()
    if has_items:
        raise LabBuddyError("Move or use up the items inside first.", code="storage_not_empty")

    StorageNode.objects.filter(lab=node.lab, path__startswith=node.path).update(archived_at=timezone.now())
    record_event(
        lab=node.lab,
        actor=actor,
        kind="storage.archived",
        storage_node=node,
        summary=f"Archived “{node.name}”",
    )


@transaction.atomic
def change_visibility(*, node, visibility, visible_groups, actor, include_contents=True):
    """Sets who can see a location. By default its contents follow."""
    from apps.items.models import Item

    if include_contents:
        nodes_to_change = StorageNode.objects.filter(lab=node.lab, path__startswith=node.path)
    else:
        nodes_to_change = StorageNode.objects.filter(pk=node.pk)
    nodes_to_change.update(visibility=visibility)
    node.visibility = visibility
    for changed_node in nodes_to_change:
        changed_node.visible_groups.set(visible_groups)

    if include_contents:
        items_inside = Item.objects.filter(storage_node__path__startswith=node.path)
        items_inside.update(visibility=visibility)
        for item in items_inside:
            item.visible_groups.set(visible_groups)

    record_event(
        lab=node.lab,
        actor=actor,
        kind="storage.visibility_changed",
        storage_node=node,
        summary=f"Changed who can see “{node.name}”",
        details={"visibility": visibility, "group_ids": [group.pk for group in visible_groups]},
    )
