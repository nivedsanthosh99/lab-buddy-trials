"""Item types every lab starts with, each with a few suggested optional fields."""

from apps.items.models import FieldDefinition, FieldKind, ItemType

PRESET_ITEM_TYPES = {
    "plasmid": {
        "name": "Plasmid",
        "fields": [
            ("backbone", "Backbone", FieldKind.TEXT),
            ("resistance", "Resistance", FieldKind.TEXT),
            ("insert", "Insert", FieldKind.TEXT),
        ],
    },
    "cell_line": {
        "name": "Cell line",
        "fields": [
            ("passage", "Passage", FieldKind.NUMBER),
            ("species", "Species", FieldKind.TEXT),
            ("mycoplasma_tested", "Mycoplasma tested on", FieldKind.DATE),
        ],
    },
    "antibody": {
        "name": "Antibody",
        "fields": [
            ("target", "Target", FieldKind.TEXT),
            ("host", "Host species", FieldKind.TEXT),
            ("dilution", "Working dilution", FieldKind.TEXT),
        ],
    },
    "oligo": {
        "name": "Oligo / primer",
        "fields": [("sequence", "Sequence (5′→3′)", FieldKind.LONG_TEXT)],
    },
    "chemical": {
        "name": "Chemical",
        "fields": [("cas_number", "CAS number", FieldKind.TEXT), ("hazard", "Hazard", FieldKind.TEXT)],
    },
    "consumable": {"name": "Consumable", "fields": []},
    "sample": {"name": "Sample", "fields": [("source", "Source", FieldKind.TEXT)]},
}


def create_preset_item_types(lab):
    for preset_key, preset in PRESET_ITEM_TYPES.items():
        item_type, _ = ItemType.objects.get_or_create(
            lab=lab, preset_key=preset_key, defaults={"name": preset["name"]}
        )
        for position, (key, label, kind) in enumerate(preset["fields"]):
            FieldDefinition.objects.get_or_create(
                item_type=item_type, key=key, defaults={"label": label, "kind": kind, "sort_order": position}
            )
