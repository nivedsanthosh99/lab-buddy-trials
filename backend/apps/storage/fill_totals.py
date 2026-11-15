"""How full each location is, counting everything inside it.

A freezer's numbers are the sum of its shelves, racks and boxes:
    total_items     items anywhere inside
    total_capacity  slots in all boxes inside (None if no box has a size)
    total_used      of those slots, how many are taken
"""

from collections import defaultdict

from apps.items.models import Item
from apps.storage.item_counts import count_items_in_storage
from apps.storage.models import StorageKind, StorageNode


def fill_totals(lab):
    nodes = list(
        StorageNode.objects.filter(lab=lab, archived_at__isnull=True).values(
            "id", "path", "kind", "rows", "columns"
        )
    )
    direct_counts = count_items_in_storage([node["id"] for node in nodes])
    slotted_counts = slotted_items_per_box([node["id"] for node in nodes if node["kind"] == StorageKind.BOX])

    totals = defaultdict(lambda: {"total_items": 0, "total_capacity": 0, "total_used": 0})
    for node in nodes:
        # The node itself and every location above it.
        ancestor_ids = [int(part) for part in node["path"].strip("/").split("/") if part]
        is_sized_box = node["kind"] == StorageKind.BOX and node["rows"] and node["columns"]
        for ancestor_id in ancestor_ids:
            totals[ancestor_id]["total_items"] += direct_counts.get(node["id"], 0)
            if is_sized_box:
                totals[ancestor_id]["total_capacity"] += node["rows"] * node["columns"]
                totals[ancestor_id]["total_used"] += slotted_counts.get(node["id"], 0)

    for node_totals in totals.values():
        if not node_totals["total_capacity"]:
            node_totals["total_capacity"] = None
            node_totals["total_used"] = None
    return totals


def slotted_items_per_box(box_ids):
    """Items that take up a slot (two tubes sharing one slot count once)."""
    slots = (
        Item.objects.filter(
            storage_node_id__in=box_ids,
            deleted_at__isnull=True,
            status__in=Item.STATUSES_IN_STORAGE,
            slot_row__isnull=False,
        )
        .values_list("storage_node_id", "slot_row", "slot_column")
        .distinct()
    )
    counts = defaultdict(int)
    for box_id, _, _ in slots:
        counts[box_id] += 1
    return counts
