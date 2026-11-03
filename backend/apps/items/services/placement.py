"""Where an item can go: checking slots and finding the next free one."""

from apps.core.errors import LabFetchError
from apps.items.models import Item
from apps.storage.slots import all_slots_in_order, slot_name


def occupied_slots(storage_node, ignoring_item=None):
    items_in_slots = Item.objects.filter(
        storage_node=storage_node,
        deleted_at__isnull=True,
        status__in=Item.STATUSES_IN_STORAGE,
        slot_row__isnull=False,
    )
    if ignoring_item is not None:
        items_in_slots = items_in_slots.exclude(pk=ignoring_item.pk)
    return set(items_in_slots.values_list("slot_row", "slot_column"))


def check_placement(storage_node, slot_row, slot_column, *, shares_slot=False, ignoring_item=None):
    """Raises a clear error if the item can't go there."""
    if storage_node is None:
        if slot_row or slot_column:
            raise LabFetchError("Choose a box before choosing a slot.", code="slot_without_box")
        return

    if not storage_node.has_slots:
        # Pouches, shelves and drawers hold items without positions.
        if slot_row or slot_column:
            raise LabFetchError(f"“{storage_node.name}” has no slots.", code="no_slots_here")
        return

    if not slot_row or not slot_column:
        raise LabFetchError("Choose a slot in the box.", code="slot_missing")
    if not (1 <= slot_row <= storage_node.rows and 1 <= slot_column <= storage_node.columns):
        raise LabFetchError("That slot isn't in this box.", code="slot_outside_box")
    if not shares_slot and (slot_row, slot_column) in occupied_slots(storage_node, ignoring_item):
        name = slot_name(storage_node, slot_row, slot_column)
        raise LabFetchError(f"Slot {name} is already used.", code="slot_taken", status_code=409)


def next_free_slot(storage_node, after=None):
    """The first empty slot reading across rows, optionally after a given slot."""
    taken_slots = occupied_slots(storage_node)
    for slot in all_slots_in_order(storage_node):
        if after is not None and slot <= tuple(after):
            continue
        if slot not in taken_slots:
            return slot
    return None


def free_slots_from(storage_node, starting_at, how_many):
    taken_slots = occupied_slots(storage_node)
    free_slots = [slot for slot in all_slots_in_order(storage_node, starting_at) if slot not in taken_slots]
    if len(free_slots) < how_many:
        raise LabFetchError(
            f"Only {len(free_slots)} free slots left from there, but {how_many} are needed.",
            code="not_enough_slots",
        )
    return free_slots[:how_many]
