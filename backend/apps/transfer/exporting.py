"""CSV export. Everything people can see can be exported: no lock-in."""

import csv

from apps.storage.slots import slot_name

EXPORT_COLUMNS = [
    "short_id",
    "name",
    "type",
    "status",
    "location",
    "slot",
    "owner",
    "concentration",
    "quantity",
    "unit",
    "expiry_date",
    "lot_number",
    "vendor",
    "external_barcode",
    "made_from",
    "notes",
    "created_at",
    "custom_fields",
]

# A cell starting with one of these is run as a formula by Excel, which can
# be abused ("CSV injection"). Such cells get a leading apostrophe.
FORMULA_STARTERS = ("=", "+", "-", "@", "\t", "\r")


def make_cell_safe(value):
    text = "" if value is None else str(value)
    return f"'{text}" if text.startswith(FORMULA_STARTERS) else text


def export_row(item, ancestor_names):
    node = item.storage_node
    location = ""
    if node is not None:
        location = " › ".join(
            [*(ancestor_names.get(ancestor_id, "") for ancestor_id in node.ancestor_ids), node.name]
        )
    custom_fields = "; ".join(f"{key}={value}" for key, value in (item.field_values or {}).items())
    values = [
        item.short_id,
        item.name,
        item.item_type.name if item.item_type_id else "",
        item.get_status_display(),
        location,
        slot_name(node, item.slot_row, item.slot_column) if node else "",
        item.owner.email,
        item.concentration,
        item.quantity,
        item.quantity_unit,
        item.expiry_date,
        item.lot.lot_number if item.lot_id else "",
        item.lot.vendor if item.lot_id else "",
        item.external_barcode,
        item.made_from.short_id if item.made_from_id else "",
        item.notes,
        item.created_at.isoformat(timespec="seconds"),
        custom_fields,
    ]
    return [make_cell_safe(value) for value in values]


class EchoBuffer:
    """Lets csv.writer hand each line straight to a streaming response."""

    def write(self, text):
        return text


def stream_items_as_csv(items, ancestor_names):
    writer = csv.writer(EchoBuffer())
    yield "﻿"  # Tells Excel the file is UTF-8, so µ and ° show correctly.
    yield writer.writerow(EXPORT_COLUMNS)
    for item in items:
        yield writer.writerow(export_row(item, ancestor_names))
