"""Label templates every lab starts with. Each is a real, filled-in layout.

Positions are written in millimetres here for readability and stored in
pixels at 96 dpi, the unit the designer and the PDF both use.
"""

from apps.labels.elements import mm_to_px
from apps.labels.models import LabelTemplate
from apps.labels.stock_library import STOCKS_BY_KEY


def element(element_id, kind, x_mm, y_mm, width_mm, height_mm, **settings):
    return {
        "id": element_id,
        "kind": kind,
        "x": round(mm_to_px(x_mm), 2),
        "y": round(mm_to_px(y_mm), 2),
        "width": round(mm_to_px(width_mm), 2),
        "height": round(mm_to_px(height_mm), 2),
        "font_size": 6,
        "bold": False,
        "mono": False,
        "caps": False,
        "align": "left",
        **settings,
    }


def field(element_id, field_key, x_mm, y_mm, width_mm, height_mm, **settings):
    return element(element_id, "field", x_mm, y_mm, width_mm, height_mm, field=field_key, **settings)


BUILT_IN_LABEL_TEMPLATES = {
    "cryo_vial_2d": {
        "name": "Cryo vial 2D",
        "stock_key": "cryovial_wrap",
        "elements": [
            field("name", "name", 0.8, 0.8, 17.4, 3.2, font_size=6.5, bold=True),
            element("code", "datamatrix", 0.8, 4.4, 7.6, 7.6, code_value="short_id"),
            field("lot", "lot", 9.2, 4.6, 9.4, 2.6, font_size=4.5, mono=True),
            field("date", "date", 9.2, 7.3, 9.4, 2.6, font_size=4.5, mono=True),
            field("id", "short_id", 9.2, 9.9, 9, 2.4, font_size=4.5, mono=True),
        ],
    },
    "cryo_cap": {
        "name": "Cryo cap",
        "stock_key": "cryovial_cap",
        "elements": [element("code", "datamatrix", 1.65, 1.65, 6.2, 6.2, code_value="short_id")],
    },
    "box_bottle": {
        "name": "Box / bottle",
        "stock_key": "bottle",
        "elements": [
            field("name", "name", 2, 1.6, 47, 4.6, font_size=9, bold=True),
            field("id", "short_id", 2, 6.6, 20, 3.4, font_size=6.5, mono=True),
            field("slot", "slot", 23, 6.6, 10, 3.4, font_size=6.5, mono=True, bold=True),
            field("box", "box", 33, 6.6, 16, 3.4, font_size=6.5, align="right"),
            field("owner", "owner", 2, 10.4, 47, 3.2, font_size=6),
            element("code", "barcode", 2, 14.2, 47, 8.6, code_value="short_id"),
        ],
    },
    "sheet_detail": {
        "name": "Full detail (Avery L7160 sheet)",
        "stock_key": "avery_l7160",
        "elements": [
            field("name", "name", 2.5, 2, 40, 5, font_size=10, bold=True),
            field("type", "type", 2.5, 7.4, 40, 3.6, font_size=7, caps=True),
            field("concentration", "concentration", 2.5, 11.4, 24, 3.6, font_size=7, mono=True),
            field("quantity", "quantity", 27, 11.4, 16, 3.6, font_size=7, mono=True),
            field("lot", "lot", 2.5, 15.4, 40, 3.6, font_size=7, mono=True),
            field("expiry", "expiry", 2.5, 19.4, 40, 3.6, font_size=7, mono=True),
            field("owner", "owner", 2.5, 23.4, 40, 3.6, font_size=7),
            field("location", "location", 2.5, 29.2, 58, 3.6, font_size=6.5, mono=True),
            element("code", "qr", 44, 2, 17, 17, code_value="link", show_code_text=True, font_size=5),
        ],
    },
    "box_lid": {
        "name": "Box lid",
        "stock_key": "box_lid",
        "elements": [
            field("name", "name", 3, 3, 44, 7, font_size=16, bold=True, align="center"),
            field("location", "location", 3, 10.5, 44, 4, font_size=7, align="center"),
            element("code", "qr", 12, 16, 26, 26, code_value="link"),
            field("id", "short_id", 3, 43.5, 44, 4, font_size=8, mono=True, align="center"),
        ],
    },
    "cryo_sheet": {
        "name": "Cryo labels (A4 sheet)",
        "stock_key": "cryo_sheet",
        "elements": [
            element("code", "qr", 0.8, 0.8, 11.4, 11.4, code_value="link"),
            field("name", "name", 13, 0.9, 19.2, 3.4, font_size=6, bold=True),
            field("id", "short_id", 13, 4.6, 19.2, 2.8, font_size=5, mono=True),
            field("date", "date", 13, 7.6, 19.2, 2.6, font_size=5, mono=True),
            field("owner", "owner", 13, 10, 19.2, 2.6, font_size=4.5),
        ],
    },
}


def stock_settings(stock_key):
    """Size, shape and page layout for a stock: a sheet of labels, or one label per page."""
    stock = STOCKS_BY_KEY[stock_key]
    settings = {
        "stock_key": stock_key,
        "shape": stock["shape"],
        "label_width_mm": stock["width_mm"],
        "label_height_mm": stock["height_mm"],
        "printable_width_mm": stock.get("printable_width_mm"),
    }
    sheet = stock.get("sheet")
    if sheet:
        return {**settings, "layout": LabelTemplate.LAYOUT_SHEET, **sheet}
    return {
        **settings,
        "layout": LabelTemplate.LAYOUT_ROLL,
        "page_width_mm": stock["width_mm"],
        "page_height_mm": stock["height_mm"],
        "columns": 1,
        "rows": 1,
        "margin_top_mm": 0,
        "margin_left_mm": 0,
        "gap_horizontal_mm": 0,
        "gap_vertical_mm": 0,
    }


def create_built_in_label_templates(lab):
    for template_key, template in BUILT_IN_LABEL_TEMPLATES.items():
        LabelTemplate.objects.get_or_create(
            lab=lab,
            built_in_key=template_key,
            defaults={
                "name": template["name"],
                "elements": template["elements"],
                **stock_settings(template["stock_key"]),
            },
        )
