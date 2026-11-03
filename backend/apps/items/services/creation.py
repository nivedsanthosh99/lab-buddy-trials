"""Adding items: one at a time, a pasted column, or aliquots of an existing tube."""

from django.db import transaction

from apps.core.errors import LabFetchError
from apps.core.short_ids import new_unique_short_id
from apps.history.recording import record_event
from apps.items.models import Item, ItemAlias
from apps.items.services.field_values import clean_field_values
from apps.items.services.lots import find_or_create_lot
from apps.items.services.normalising import refresh_search_text
from apps.items.services.placement import check_placement, free_slots_from
from apps.storage.slots import slot_name

MAXIMUM_ITEMS_AT_ONCE = 500


@transaction.atomic
def create_item(
    *,
    lab,
    actor,
    name,
    storage_node=None,
    slot_row=None,
    slot_column=None,
    item_type=None,
    aliases=(),
    lot_number="",
    lot_vendor="",
    field_values=None,
    event_summary=None,
    **other_fields,
):
    name = (name or "").strip()
    if not name:
        raise LabFetchError("Every item needs a name.", code="name_missing", fields={"name": "Required"})

    if item_type is None and storage_node is not None:
        item_type = storage_node.usual_item_type
    check_placement(storage_node, slot_row, slot_column, shares_slot=other_fields.get("shares_slot", False))

    other_fields.setdefault("owner", actor)
    # New items are as private as the box they go in, unless told otherwise.
    other_fields.setdefault("visibility", storage_node.visibility if storage_node else "organization")
    lot = other_fields.pop("lot", None) or find_or_create_lot(
        lab=lab, lot_number=lot_number, vendor=lot_vendor
    )
    item = Item.objects.create(
        lab=lab,
        name=name[:200],
        item_type=item_type,
        storage_node=storage_node,
        slot_row=slot_row,
        slot_column=slot_column,
        short_id=new_unique_short_id(Item),
        field_values=clean_field_values(item_type, field_values),
        lot=lot,
        created_by=actor,
        **other_fields,
    )
    if storage_node is not None and item.visibility == storage_node.visibility:
        item.visible_groups.set(storage_node.visible_groups.all())
    set_aliases(item, aliases)

    record_event(
        lab=lab,
        actor=actor,
        kind="item.created",
        item=item,
        storage_node=storage_node,
        summary=event_summary or f"Added “{item.name}”{describe_place(storage_node, slot_row, slot_column)}",
    )
    return item


def set_aliases(item, alias_texts):
    cleaned_aliases = {text.strip()[:200] for text in alias_texts if text and text.strip()}
    item.aliases.exclude(text__in=cleaned_aliases).delete()
    for alias_text in cleaned_aliases:
        ItemAlias.objects.get_or_create(item=item, text=alias_text)
    refresh_search_text(item)


def describe_place(storage_node, slot_row, slot_column):
    if storage_node is None:
        return ""
    slot_text = slot_name(storage_node, slot_row, slot_column)
    return f" to {storage_node.name}" + (f" {slot_text}" if slot_text else "")


@transaction.atomic
def fill_box_from_names(*, lab, actor, storage_node, names, starting_slot=(1, 1), **shared_fields):
    """Paste a column from Excel: each line becomes an item in the next free slot."""
    names = [name.strip() for name in names if name and name.strip()]
    if not names:
        raise LabFetchError("Paste at least one name.", code="nothing_to_add")
    if len(names) > MAXIMUM_ITEMS_AT_ONCE:
        raise LabFetchError(f"Add at most {MAXIMUM_ITEMS_AT_ONCE} items at once.", code="too_many")

    if not storage_node.has_slots:
        return [
            create_item(lab=lab, actor=actor, name=name, storage_node=storage_node, **shared_fields)
            for name in names
        ]

    target_slots = free_slots_from(storage_node, starting_slot, len(names))
    return [
        create_item(
            lab=lab,
            actor=actor,
            name=name,
            storage_node=storage_node,
            slot_row=slot_row,
            slot_column=slot_column,
            **shared_fields,
        )
        for name, (slot_row, slot_column) in zip(names, target_slots, strict=True)
    ]


@transaction.atomic
def split_into_aliquots(
    *, source_item, actor, how_many, storage_node, starting_slot=(1, 1), quantity_each=None
):
    """Makes N copies of a tube, each linked back to the original."""
    if not 1 <= how_many <= 200:
        raise LabFetchError("Make between 1 and 200 aliquots.", code="aliquot_count")

    target_slots = (
        free_slots_from(storage_node, starting_slot, how_many)
        if storage_node.has_slots
        else [(None, None)] * how_many
    )
    aliquots = []
    for number, (slot_row, slot_column) in enumerate(target_slots, start=1):
        aliquots.append(
            create_item(
                lab=source_item.lab,
                actor=actor,
                name=f"{source_item.name} #{number}",
                storage_node=storage_node,
                slot_row=slot_row,
                slot_column=slot_column,
                item_type=source_item.item_type,
                field_values=source_item.field_values,
                concentration=source_item.concentration,
                quantity=quantity_each,
                quantity_unit=source_item.quantity_unit,
                expiry_date=source_item.expiry_date,
                lot=source_item.lot,
                made_from=source_item,
                is_aliquot=True,
                event_summary=f"Made as aliquot {number} of “{source_item.name}”",
            )
        )

    record_event(
        lab=source_item.lab,
        actor=actor,
        kind="item.aliquoted",
        item=source_item,
        summary=f"Split into {how_many} aliquots",
        details={"aliquot_ids": [aliquot.pk for aliquot in aliquots]},
    )
    return aliquots
