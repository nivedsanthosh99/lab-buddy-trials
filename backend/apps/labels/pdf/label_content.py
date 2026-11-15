"""What goes on one label: a value for every field, and the values codes can encode."""

from dataclasses import dataclass

from django.utils import timezone

from apps.labels.elements import LABEL_FIELDS
from apps.storage.slots import slot_name


@dataclass(frozen=True)
class LabelContent:
    values: dict
    code_values: dict  # {"link": "https://…/q/K7QM2XRP", "short_id": "K7QM2XRP"}


def item_label(item, qr_link):
    node = item.storage_node
    quantity = (
        f"{item.quantity.normalize()} {item.quantity_unit}".strip() if item.quantity is not None else ""
    )
    values = {
        "name": item.name,
        "short_id": item.short_id,
        "slot": slot_name(node, item.slot_row, item.slot_column) if node else "",
        "box": node.name if node else "",
        "location": describe_item_location(item),
        "owner": item.owner.display_name,
        "date": timezone.localdate(item.created_at).isoformat(),
        "concentration": item.concentration,
        "quantity": quantity,
        "type": item.item_type.name if item.item_type_id else "",
        "lot": f"Lot {item.lot.lot_number}" if item.lot_id else "",
        "expiry": f"Exp {item.expiry_date.isoformat()}" if item.expiry_date else "",
    }
    return LabelContent(values=values, code_values={"link": qr_link, "short_id": item.short_id})


def storage_label(node, qr_link):
    values = dict.fromkeys(LABEL_FIELDS, "")
    values.update(
        {
            "name": node.name,
            "short_id": node.short_id,
            "box": node.name,
            "location": node.parent.name if node.parent_id else "",
            "owner": node.owner_group.name if node.owner_group_id else "",
            "date": timezone.localdate(node.created_at).isoformat(),
            "type": node.get_kind_display(),
        }
    )
    return LabelContent(values=values, code_values={"link": qr_link, "short_id": node.short_id})


def describe_item_location(item):
    if item.storage_node_id is None:
        return ""
    slot_text = slot_name(item.storage_node, item.slot_row, item.slot_column)
    return f"{item.storage_node.name} {slot_text}".strip()
