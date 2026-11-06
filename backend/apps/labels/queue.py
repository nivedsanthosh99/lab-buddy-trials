"""Each person's label queue: what is waiting to be printed, in the order it was added."""

from apps.access.policies import get_visible_storage_node, visible_items, visible_storage_nodes
from apps.items.models import Item
from apps.labels.models import LabelQueueEntry

MAXIMUM_QUEUE_LENGTH = 2000


def queue_entries(request):
    return LabelQueueEntry.objects.filter(lab=request.user.lab, user=request.user)


def queued_records(request):
    """[(entry, item or None, location or None)], skipping anything the person can no longer see."""
    entries = list(queue_entries(request))
    items_by_id = {
        item.pk: item
        for item in visible_items(request)
        .filter(pk__in=[entry.item_id for entry in entries if entry.item_id])
        .select_related("owner", "item_type", "lot", "storage_node")
    }
    nodes_by_id = {
        node.pk: node
        for node in visible_storage_nodes(request)
        .filter(pk__in=[entry.storage_node_id for entry in entries if entry.storage_node_id])
        .select_related("parent", "owner_group")
    }
    records = []
    for entry in entries:
        item = items_by_id.get(entry.item_id)
        node = nodes_by_id.get(entry.storage_node_id)
        if item or node:
            records.append((entry, item, node))
    return records


def add_to_queue(request, *, item_ids=(), storage_node_ids=(), whole_box=None):
    """Adds what the person can see and isn't queued yet. Returns the new entries."""
    wanted_item_ids = list(item_ids)
    if whole_box:
        box = get_visible_storage_node(request, whole_box)
        wanted_item_ids += list(
            visible_items(request)
            .filter(storage_node=box, status__in=Item.STATUSES_IN_STORAGE)
            .order_by("slot_row", "slot_column")
            .values_list("pk", flat=True)
        )
    visible_item_ids = set(visible_items(request).filter(pk__in=wanted_item_ids).values_list("pk", flat=True))
    visible_node_ids = set(
        visible_storage_nodes(request).filter(pk__in=storage_node_ids).values_list("pk", flat=True)
    )
    already_queued = queue_entries(request)
    queued_item_ids = set(already_queued.filter(item__isnull=False).values_list("item_id", flat=True))
    queued_node_ids = set(already_queued.filter(storage_node__isnull=False).values_list("storage_node_id", flat=True))
    room_left = MAXIMUM_QUEUE_LENGTH - already_queued.count()

    new_entries = []
    for item_id in dict.fromkeys(wanted_item_ids):  # Keeps the order, drops repeats.
        if item_id in visible_item_ids and item_id not in queued_item_ids:
            new_entries.append(LabelQueueEntry(lab=request.user.lab, user=request.user, item_id=item_id))
    for node_id in dict.fromkeys(storage_node_ids):
        if node_id in visible_node_ids and node_id not in queued_node_ids:
            new_entries.append(LabelQueueEntry(lab=request.user.lab, user=request.user, storage_node_id=node_id))
    new_entries = new_entries[: max(room_left, 0)]
    for entry in new_entries:  # One by one, so the added_at order is the order chosen.
        entry.save()
    return new_entries
