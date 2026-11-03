"""Undo the last thing you did to an item, within 15 minutes.

Undo never deletes history: it performs the opposite action, which is
recorded as a new event that points back to the one it reverses.
"""

from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.core.errors import LabBuddyError
from apps.history.models import Event
from apps.history.recording import record_event
from apps.items.models import ItemStatus
from apps.items.services import custody
from apps.storage.models import StorageNode

UNDO_WINDOW = timedelta(minutes=15)

# The permission needed to undo each kind of event.
UNDOABLE_EVENT_PERMISSIONS = {
    "item.moved": "items.move",
    "item.taken_out": "items.use",
    "item.put_back": "items.use",
    "item.used_some": "items.use",
    "item.used_up": "items.use",
    "item.disposed": "items.dispose",
    "item.trashed": "items.restore",
    "item.owner_changed": "items.edit_any",
}


def find_undoable_event(item, actor):
    latest_event = Event.objects.filter(item=item).order_by("-created_at", "-id").first()
    if latest_event is None or latest_event.actor_id != actor.pk:
        return None
    if latest_event.kind not in UNDOABLE_EVENT_PERMISSIONS:
        return None
    if timezone.now() - latest_event.created_at > UNDO_WINDOW:
        return None
    return latest_event


@transaction.atomic
def undo_event(*, item, actor, event):
    def undo_move():
        previous_place = event.details["from"]
        previous_node = StorageNode.objects.filter(pk=previous_place["storage_node_id"], lab=item.lab).first()
        custody.move_item(
            item=item,
            actor=actor,
            storage_node=previous_node,
            slot_row=previous_place["slot_row"],
            slot_column=previous_place["slot_column"],
            reason="Undo",
        )

    def undo_use_some():
        item.quantity = Decimal(event.details["previous_quantity"])
        item.save(update_fields=["quantity", "updated_at"])

    def undo_gone():
        custody.bring_back(
            item=item,
            actor=actor,
            status=event.details.get("previous_status", ItemStatus.IN_STORAGE),
            reason="Undo",
        )

    def undo_owner_change():
        previous_owner = User.objects.filter(pk=event.details["previous_owner_id"], lab=item.lab).first()
        if previous_owner is None:
            raise LabBuddyError("The previous owner no longer exists.", code="cannot_undo")
        custody.change_owner(item=item, actor=actor, new_owner=previous_owner)

    reverse_action = {
        "item.moved": undo_move,
        "item.taken_out": lambda: custody.put_back(item=item, actor=actor),
        "item.put_back": lambda: custody.take_out(item=item, actor=actor),
        "item.used_some": undo_use_some,
        "item.used_up": undo_gone,
        "item.disposed": undo_gone,
        "item.trashed": lambda: custody.restore_from_trash(item=item, actor=actor),
        "item.owner_changed": undo_owner_change,
    }[event.kind]

    reverse_action()
    return record_event(
        lab=item.lab,
        actor=actor,
        kind="item.undone",
        item=item,
        summary=f"Undid: {event.summary}",
        details={"undone_event_id": event.pk},
    )
