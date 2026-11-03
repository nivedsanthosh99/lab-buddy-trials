"""Turns IDs sent by the browser into records, checking each one belongs
to this lab and is visible to the user. Never trust an ID from a request."""

from rest_framework.exceptions import ValidationError

from apps.access.models import Group
from apps.access.policies import can_open_storage_node, get_visible_item
from apps.items.models import ItemType
from apps.storage.models import StorageNode


def find_item_type(request, item_type_id):
    if item_type_id is None:
        return None
    item_type = ItemType.objects.filter(lab=request.user.lab, pk=item_type_id).first()
    if item_type is None:
        raise ValidationError({"item_type": "Unknown item type."})
    return item_type


def find_storage_node(request, storage_node_id):
    if storage_node_id is None:
        return None
    node = StorageNode.objects.filter(
        lab=request.user.lab, pk=storage_node_id, archived_at__isnull=True
    ).first()
    if node is None or not can_open_storage_node(request, node):
        raise ValidationError({"storage_node": "Unknown storage location."})
    return node


def find_made_from(request, item_id):
    if item_id is None:
        return None
    return get_visible_item(request, item_id)


def find_groups(request, group_ids):
    groups = list(Group.objects.filter(lab=request.user.lab, pk__in=group_ids or []))
    if len(groups) != len(set(group_ids or [])):
        raise ValidationError({"visible_group_ids": "Unknown group."})
    return groups


def ancestor_names_for(items_or_nodes):
    """Names of every ancestor of the given items' storage, for breadcrumbs."""
    ancestor_ids = set()
    for record in items_or_nodes:
        node = getattr(record, "storage_node", record)
        if node is not None:
            ancestor_ids.update(node.ancestor_ids)
    return dict(StorageNode.objects.filter(pk__in=ancestor_ids).values_list("id", "name"))
