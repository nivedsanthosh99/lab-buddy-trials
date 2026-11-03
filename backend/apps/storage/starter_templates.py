"""Ready-made layouts so a lab can map a freezer in under five minutes.

Each template describes a unit and what's inside it. Boxes are added
separately (or with "add boxes"), because labs fill racks over time.
"""

from django.db import transaction

from apps.storage.models import StorageKind
from apps.storage.tree_changes import create_storage_node

BOX_SIZES = {
    "9x9": (9, 9),
    "10x10": (10, 10),
    "8x12": (8, 12),
    "5x5": (5, 5),
    "4x4": (4, 4),
}

STARTER_TEMPLATES = {
    "upright_minus_80": {
        "title": "Upright −80 °C freezer",
        "unit": {"kind": StorageKind.FREEZER, "temperature_label": "−80 °C"},
        "sections": {"kind": StorageKind.SHELF, "count": 5, "name": "Shelf {number}"},
        "inside_each_section": {"kind": StorageKind.RACK, "count": 4, "name": "Rack {letter}"},
    },
    "chest_minus_80": {
        "title": "Chest −80 °C freezer",
        "unit": {"kind": StorageKind.FREEZER, "temperature_label": "−80 °C"},
        "sections": {"kind": StorageKind.RACK, "count": 12, "name": "Rack {number}"},
    },
    "minus_20": {
        "title": "−20 °C freezer",
        "unit": {"kind": StorageKind.FREEZER, "temperature_label": "−20 °C"},
        "sections": {"kind": StorageKind.SHELF, "count": 4, "name": "Shelf {number}"},
    },
    "fridge": {
        "title": "Fridge (4 °C)",
        "unit": {"kind": StorageKind.FRIDGE, "temperature_label": "4 °C"},
        "sections": {"kind": StorageKind.SHELF, "count": 4, "name": "Shelf {number}"},
    },
    "ln2_dewar": {
        "title": "Liquid nitrogen dewar",
        "unit": {"kind": StorageKind.DEWAR, "temperature_label": "−196 °C"},
        "sections": {"kind": StorageKind.RACK, "count": 6, "name": "Canister {number}"},
    },
    "chemical_cabinet": {
        "title": "Chemical cabinet",
        "unit": {"kind": StorageKind.CABINET},
        "sections": {"kind": StorageKind.SHELF, "count": 5, "name": "Shelf {number}"},
    },
}


def numbered_name(pattern, number):
    letter = chr(ord("A") + number - 1) if number <= 26 else str(number)
    return pattern.format(number=number, letter=letter)


@transaction.atomic
def create_from_starter_template(*, lab, actor, template_key, unit_name, parent=None):
    template = STARTER_TEMPLATES[template_key]
    unit = create_storage_node(lab=lab, actor=actor, parent=parent, name=unit_name, **template["unit"])

    section_plan = template["sections"]
    inner_plan = template.get("inside_each_section")
    for section_number in range(1, section_plan["count"] + 1):
        section = create_storage_node(
            lab=lab,
            actor=actor,
            parent=unit,
            kind=section_plan["kind"],
            name=numbered_name(section_plan["name"], section_number),
            sort_order=section_number,
        )
        if not inner_plan:
            continue
        for inner_number in range(1, inner_plan["count"] + 1):
            create_storage_node(
                lab=lab,
                actor=actor,
                parent=section,
                kind=inner_plan["kind"],
                name=numbered_name(inner_plan["name"], inner_number),
                sort_order=inner_number,
            )
    return unit


@transaction.atomic
def create_boxes(
    *, lab, actor, parent, count, name_pattern, rows, columns, first_number=1, usual_item_type=None
):
    """Adds several identical boxes at once, e.g. "Box 1" … "Box 12"."""
    return [
        create_storage_node(
            lab=lab,
            actor=actor,
            parent=parent,
            kind=StorageKind.BOX,
            name=numbered_name(name_pattern, number),
            rows=rows,
            columns=columns,
            sort_order=number,
            usual_item_type=usual_item_type,
        )
        for number in range(first_number, first_number + count)
    ]
