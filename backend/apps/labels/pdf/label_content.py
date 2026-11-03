"""What is printed on each label: lines of text and the QR code link."""

from dataclasses import dataclass

from django.utils import timezone

from apps.storage.slots import slot_name


@dataclass(frozen=True)
class LabelContent:
    lines: list
    qr_text: str | None


def item_label(item, field_names, qr_link):
    values = {
        "name": item.name,
        "short_id": item.short_id,
        "date": timezone.localdate(item.created_at).isoformat(),
        "owner": item.owner.display_name,
        "concentration": item.concentration,
        "type": item.item_type.name if item.item_type_id else "",
        "location": describe_item_location(item),
        "lot": f"Lot {item.lot.lot_number}" if item.lot_id else "",
    }
    return LabelContent(lines=pick_lines(values, field_names), qr_text=qr_link)


def storage_label(node, field_names, qr_link):
    values = {
        "name": node.name,
        "short_id": node.short_id,
        "owner": node.owner_group.name if node.owner_group_id else "",
        "location": node.parent.name if node.parent_id else "",
        "date": timezone.localdate(node.created_at).isoformat(),
        "type": node.get_kind_display(),
    }
    return LabelContent(lines=pick_lines(values, field_names), qr_text=qr_link)


def pick_lines(values, field_names):
    return [values[field_name] for field_name in field_names if values.get(field_name)]


def describe_item_location(item):
    if item.storage_node_id is None:
        return ""
    slot_text = slot_name(item.storage_node, item.slot_row, item.slot_column)
    return f"{item.storage_node.name} {slot_text}".strip()
