"""Adding an identical, empty copy of a location next to it in the layout builder.

The copy has the same kind, size and everything inside it (racks, boxes,
their sizes and places), but no items. Its name counts on from its
neighbours: a copy of "Shelf 3" among Shelf 1–4 is called "Shelf 5".
"""

import re

from django.db import transaction

from apps.core.errors import LabFetchError
from apps.storage.layout import lay_out_children, make_room, save_cells, siblings_of
from apps.storage.models import StorageNode
from apps.storage.tree_changes import create_storage_node

MAXIMUM_LOCATIONS_COPIED = 500
NAME_ENDING_IN_NUMBER = re.compile(r"^(.*?)(\d+)$")


def next_copy_name(name, sibling_names):
    match = NAME_ENDING_IN_NUMBER.match(name)
    if match:
        prefix, digits = match.groups()
        numbers = [
            int(sibling_match.group(2))
            for sibling_name in sibling_names
            if (sibling_match := NAME_ENDING_IN_NUMBER.match(sibling_name)) and sibling_match.group(1) == prefix
        ]
        return f"{prefix}{str(max(numbers, default=0) + 1).zfill(len(digits))}"[:150]
    copy_number = 2
    while f"{name} {copy_number}" in sibling_names:
        copy_number += 1
    return f"{name} {copy_number}"[:150]


def locations_inside(node):
    return StorageNode.objects.filter(lab=node.lab, path__startswith=node.path, archived_at__isnull=True)


@transaction.atomic
def add_copy_beside(*, node, side, actor, copyable_ids):
    """Creates an empty copy of `node` on one side of it. Returns the copy.

    Only locations in `copyable_ids` (those the person can open) are copied,
    so a copy never reveals a private box's name.
    """
    if locations_inside(node).count() > MAXIMUM_LOCATIONS_COPIED:
        raise LabFetchError("That location holds too much to copy at once.", code="copy_too_big")

    parent = node.parent
    siblings = siblings_of(parent, node.lab)
    positions = lay_out_children(parent, siblings)
    target_cell = make_room(positions, positions[node.pk], side)
    save_cells(siblings, positions)

    copy = copy_structure(
        source=node,
        parent=parent,
        name=next_copy_name(node.name, {sibling.name for sibling in siblings}),
        cell=target_cell,
        actor=actor,
        copyable_ids=copyable_ids,
    )
    return copy


def copy_structure(*, source, parent, name, cell, actor, copyable_ids):
    copy = create_storage_node(
        lab=source.lab,
        actor=actor,
        parent=parent,
        name=name,
        kind=source.kind,
        temperature_label=source.temperature_label,
        rows=source.rows,
        columns=source.columns,
        slot_naming=source.slot_naming,
        usual_item_type=source.usual_item_type,
        child_layout=source.child_layout,
        sort_order=source.sort_order,
        grid_row=cell[0],
        grid_column=cell[1],
        visibility=source.visibility,
        owner_group=source.owner_group,
        visible_groups=list(source.visible_groups.all()),
    )
    children = siblings_of(source, source.lab)
    child_cells = lay_out_children(source, children)
    for child in children:
        if child.pk in copyable_ids:
            copy_structure(
                source=child,
                parent=copy,
                name=child.name,
                cell=child_cells[child.pk],
                actor=actor,
                copyable_ids=copyable_ids,
            )
    return copy
