"""Label templates every lab starts with. Sizes are common cryo and box labels."""

from apps.labels.models import LabelTemplate

BUILT_IN_LABEL_TEMPLATES = {
    "cryo_tube_sheet": {
        "name": "Cryo tube labels (A4 sheet, 33 × 13 mm)",
        "layout": LabelTemplate.LAYOUT_SHEET,
        "label_width_mm": 33,
        "label_height_mm": 13,
        "columns": 5,
        "rows": 20,
        "margin_top_mm": 12,
        "margin_left_mm": 13,
        "gap_horizontal_mm": 4,
        "gap_vertical_mm": 1,
        "fields": ["name", "short_id", "date", "owner"],
        "font_size_pt": 6,
    },
    "cryo_cap_round": {
        "name": "Cryo cap dots (A4 sheet, 11 mm)",
        "layout": LabelTemplate.LAYOUT_SHEET,
        "label_width_mm": 11,
        "label_height_mm": 11,
        "columns": 14,
        "rows": 22,
        "margin_top_mm": 10,
        "margin_left_mm": 10,
        "gap_horizontal_mm": 2,
        "gap_vertical_mm": 1.5,
        "fields": ["short_id"],
        "include_qr_code": True,
        "font_size_pt": 4,
    },
    "box_label": {
        "name": "Box side labels (A4 sheet, 70 × 25 mm)",
        "layout": LabelTemplate.LAYOUT_SHEET,
        "label_width_mm": 70,
        "label_height_mm": 25,
        "columns": 3,
        "rows": 11,
        "margin_top_mm": 10,
        "margin_left_mm": 0,
        "gap_horizontal_mm": 0,
        "gap_vertical_mm": 0,
        "fields": ["name", "short_id", "owner", "location"],
        "font_size_pt": 9,
    },
    "bottle_label": {
        "name": "Bottle labels (A4 sheet, 63.5 × 38.1 mm)",
        "layout": LabelTemplate.LAYOUT_SHEET,
        "label_width_mm": 63.5,
        "label_height_mm": 38.1,
        "columns": 3,
        "rows": 7,
        "margin_top_mm": 15.1,
        "margin_left_mm": 7.2,
        "gap_horizontal_mm": 2.5,
        "gap_vertical_mm": 0,
        "fields": ["name", "short_id", "date", "owner", "lot", "concentration"],
        "font_size_pt": 9,
    },
    "label_printer_roll": {
        "name": "Label printer roll (38 × 13 mm, one per page)",
        "layout": LabelTemplate.LAYOUT_ROLL,
        "label_width_mm": 38,
        "label_height_mm": 13,
        "page_width_mm": 38,
        "page_height_mm": 13,
        "fields": ["name", "short_id", "date"],
        "font_size_pt": 6,
    },
}


def create_built_in_label_templates(lab):
    for template_key, template_settings in BUILT_IN_LABEL_TEMPLATES.items():
        LabelTemplate.objects.get_or_create(lab=lab, built_in_key=template_key, defaults=template_settings)
