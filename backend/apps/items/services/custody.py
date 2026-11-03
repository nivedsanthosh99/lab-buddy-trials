"""Everything that happens to an item after it's added.

Each action saves the change and writes a history event with enough detail
to show it and to undo it. Permission checks are done by the views.
"""

from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.core.errors import LabFetchError
from apps.history.recording import record_event
from apps.items.models import ItemStatus
from apps.items.services.creation import describe_place
from apps.items.services.placement import check_placement, occupied_slots
from apps.items.services.visibility_rules import tighten_to_container


def remember_place(item):
    return {
        "storage_node_id": item.storage_node_id,
        "slot_row": item.slot_row,
        "slot_column": item.slot_column,
    }


def require_status(item, allowed_statuses, message):
    if item.status not in allowed_statuses:
        raise LabFetchError(message, code="wrong_status")


@transaction.atomic
def move_item(*, item, actor, storage_node, slot_row=None, slot_column=None, reason=""):
    require_status(item, [ItemStatus.IN_STORAGE, ItemStatus.TAKEN_OUT], "Only items in storage can be moved.")
    check_placement(storage_node, slot_row, slot_column, shares_slot=item.shares_slot, ignoring_item=item)

    previous_place = remember_place(item)
    item.storage_node, item.slot_row, item.slot_column = storage_node, slot_row, slot_column
    item.save(update_fields=["storage_node", "slot_row", "slot_column", "updated_at"])
    tighten_to_container(item, storage_node)

    return record_event(
        lab=item.lab,
        actor=actor,
        kind="item.moved",
        item=item,
        storage_node=storage_node,
        reason=reason,
        summary=f"Moved{describe_place(storage_node, slot_row, slot_column)}",
        details={"from": previous_place, "to": remember_place(item)},
    )


@transaction.atomic
def take_out(*, item, actor, reason=""):
    require_status(item, [ItemStatus.IN_STORAGE], "This item is not in storage right now.")
    item.status = ItemStatus.TAKEN_OUT
    item.save(update_fields=["status", "updated_at"])
    return record_event(
        lab=item.lab,
        actor=actor,
        kind="item.taken_out",
        item=item,
        reason=reason,
        summary="Taken out (slot kept free for it)",
    )


@transaction.atomic
def put_back(*, item, actor):
    require_status(item, [ItemStatus.TAKEN_OUT], "This item wasn't taken out.")
    item.status = ItemStatus.IN_STORAGE
    item.save(update_fields=["status", "updated_at"])
    return record_event(lab=item.lab, actor=actor, kind="item.put_back", item=item, summary="Put back")


@transaction.atomic
def use_some(*, item, actor, amount):
    if item.quantity is None:
        raise LabFetchError("This item has no quantity to use from.", code="no_quantity")
    amount = Decimal(str(amount))
    if amount <= 0:
        raise LabFetchError("Enter an amount above zero.", code="invalid_amount")

    previous_quantity = item.quantity
    item.quantity = max(Decimal(0), item.quantity - amount)
    item.save(update_fields=["quantity", "updated_at"])
    unit = f" {item.quantity_unit}" if item.quantity_unit else ""
    event = record_event(
        lab=item.lab,
        actor=actor,
        kind="item.used_some",
        item=item,
        summary=f"Used {amount.normalize()}{unit} ({item.quantity.normalize()}{unit} left)",
        details={"previous_quantity": str(previous_quantity), "amount": str(amount)},
    )
    if item.quantity == 0:
        mark_used_up(item=item, actor=actor)
    return event


@transaction.atomic
def mark_used_up(*, item, actor, reason=""):
    require_status(item, [ItemStatus.IN_STORAGE, ItemStatus.TAKEN_OUT], "This item is already gone.")
    previous_status = item.status
    item.status = ItemStatus.USED_UP
    item.save(update_fields=["status", "updated_at"])
    return record_event(
        lab=item.lab,
        actor=actor,
        kind="item.used_up",
        item=item,
        reason=reason,
        summary="Marked as used up",
        details={"previous_status": previous_status, "place": remember_place(item)},
    )


@transaction.atomic
def dispose(*, item, actor, reason=""):
    require_status(item, [ItemStatus.IN_STORAGE, ItemStatus.TAKEN_OUT], "This item is already gone.")
    previous_status = item.status
    item.status = ItemStatus.DISPOSED
    item.save(update_fields=["status", "updated_at"])
    return record_event(
        lab=item.lab,
        actor=actor,
        kind="item.disposed",
        item=item,
        reason=reason,
        summary="Disposed",
        details={"previous_status": previous_status, "place": remember_place(item)},
    )


@transaction.atomic
def bring_back(*, item, actor, status, reason=""):
    """Reverses "used up" or "disposed", if the old slot is still free."""
    require_status(item, [ItemStatus.USED_UP, ItemStatus.DISPOSED], "This item is still in storage.")
    slot_still_free = item.slot_row is None or (item.slot_row, item.slot_column) not in occupied_slots(
        item.storage_node, ignoring_item=item
    )
    if not slot_still_free:
        raise LabFetchError(
            "Its old slot is now used by something else. Move it somewhere first.",
            code="slot_taken",
            status_code=409,
        )
    item.status = status
    item.save(update_fields=["status", "updated_at"])
    return record_event(
        lab=item.lab,
        actor=actor,
        kind="item.brought_back",
        item=item,
        reason=reason,
        summary="Brought back into storage",
    )


@transaction.atomic
def change_owner(*, item, actor, new_owner):
    if new_owner.lab_id != item.lab_id or not new_owner.is_active:
        raise LabFetchError("Choose someone in this lab.", code="invalid_owner")
    previous_owner = item.owner
    item.owner = new_owner
    item.save(update_fields=["owner", "updated_at"])
    return record_event(
        lab=item.lab,
        actor=actor,
        kind="item.owner_changed",
        item=item,
        summary=f"Owner changed from {previous_owner.display_name} to {new_owner.display_name}",
        details={"previous_owner_id": previous_owner.pk, "new_owner_id": new_owner.pk},
    )


@transaction.atomic
def move_to_trash(*, item, actor, reason=""):
    if item.deleted_at:
        raise LabFetchError("This item is already in the trash.", code="already_trashed")
    item.deleted_at = timezone.now()
    item.deleted_by = actor
    item.save(update_fields=["deleted_at", "deleted_by", "updated_at"])
    return record_event(
        lab=item.lab, actor=actor, kind="item.trashed", item=item, reason=reason, summary="Moved to the trash"
    )


@transaction.atomic
def restore_from_trash(*, item, actor):
    if not item.deleted_at:
        raise LabFetchError("This item isn't in the trash.", code="not_trashed")
    summary = "Restored from the trash"
    if item.is_in_storage and item.slot_row is not None:
        if (item.slot_row, item.slot_column) in occupied_slots(item.storage_node, ignoring_item=item):
            # Its old slot was filled while it was in the trash; restore it without a place.
            item.storage_node, item.slot_row, item.slot_column = None, None, None
            summary = "Restored from the trash (its old slot was taken, so it has no location yet)"
    item.deleted_at = None
    item.deleted_by = None
    item.save(
        update_fields=["deleted_at", "deleted_by", "storage_node", "slot_row", "slot_column", "updated_at"]
    )
    return record_event(lab=item.lab, actor=actor, kind="item.restored", item=item, summary=summary)
