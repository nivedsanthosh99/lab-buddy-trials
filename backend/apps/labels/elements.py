"""The parts of a label layout and how they are checked.

A layout is a list of elements. Positions and sizes are stored in pixels at
96 dpi (as in the Stagewise designer), so the same numbers drive the screen,
the thumbnails and the PDF without conversion drift:

    1 mm = 96 / 25.4 px        1 px = 0.75 pt in the PDF

    {"id": "e1", "kind": "field", "field": "name", "x": 4, "y": 3, "width": 60, "height": 12,
     "font_size": 7, "bold": true, "mono": false, "caps": false, "align": "left"}
"""

from rest_framework import serializers

PIXELS_PER_MM = 96 / 25.4

ELEMENT_KINDS = ["field", "text", "qr", "barcode", "datamatrix", "divider"]
CODE_KINDS = {"qr", "barcode", "datamatrix"}

# What a field element can show. The same keys are used for items and boxes.
LABEL_FIELDS = {
    "name": "Name",
    "short_id": "Short ID",
    "slot": "Slot",
    "box": "Box",
    "location": "Location",
    "owner": "Owner",
    "date": "Date added",
    "concentration": "Concentration",
    "quantity": "Quantity",
    "type": "Type",
    "lot": "Lot",
    "expiry": "Expiry",
}

# What a code element encodes. "link" is the private QR link (/q/<id>).
CODE_VALUES = {"link": "Link to the item (opens it when scanned)", "short_id": "Short ID"}

MAXIMUM_ELEMENTS = 40
MAXIMUM_TEXT_LENGTH = 200
LARGEST_LABEL_PX = 1000 * PIXELS_PER_MM


def mm_to_px(millimetres):
    return float(millimetres) * PIXELS_PER_MM


class ElementSerializer(serializers.Serializer):
    id = serializers.CharField(max_length=20)
    kind = serializers.ChoiceField(choices=ELEMENT_KINDS)
    x = serializers.FloatField(min_value=0, max_value=LARGEST_LABEL_PX)
    y = serializers.FloatField(min_value=0, max_value=LARGEST_LABEL_PX)
    width = serializers.FloatField(min_value=1, max_value=LARGEST_LABEL_PX)
    height = serializers.FloatField(min_value=0.5, max_value=LARGEST_LABEL_PX)
    field = serializers.ChoiceField(choices=list(LABEL_FIELDS), required=False, allow_blank=True)
    text = serializers.CharField(max_length=MAXIMUM_TEXT_LENGTH, required=False, allow_blank=True)
    code_value = serializers.ChoiceField(choices=list(CODE_VALUES), required=False)
    show_code_text = serializers.BooleanField(required=False, default=False)
    font_size = serializers.FloatField(min_value=3, max_value=72, required=False, default=7)
    bold = serializers.BooleanField(required=False, default=False)
    mono = serializers.BooleanField(required=False, default=False)
    caps = serializers.BooleanField(required=False, default=False)
    align = serializers.ChoiceField(choices=["left", "center", "right"], required=False, default="left")

    def validate(self, element):
        if element["kind"] == "field" and not element.get("field"):
            raise serializers.ValidationError("A data field needs to say which field it shows.")
        if element["kind"] in CODE_KINDS:
            element.setdefault("code_value", "link" if element["kind"] == "qr" else "short_id")
        return element


def clean_elements(submitted_elements):
    if not isinstance(submitted_elements, list) or len(submitted_elements) > MAXIMUM_ELEMENTS:
        raise serializers.ValidationError(f"A label can have at most {MAXIMUM_ELEMENTS} elements.")
    form = ElementSerializer(data=submitted_elements, many=True)
    form.is_valid(raise_exception=True)
    elements = form.validated_data
    clashes = overlapping_pairs(elements)
    if clashes:
        described = "; ".join(f"“{describe(first)}” and “{describe(second)}”" for first, second in clashes[:3])
        raise serializers.ValidationError(f"Elements on a label can't overlap: {described}. Move them apart.")
    return elements


# Less shared area than this (in px) counts as touching, not overlapping. Same as the designer.
TOUCHING_TOLERANCE_PX = 0.5


def overlapping_pairs(elements):
    pairs = []
    for index, first in enumerate(elements):
        for second in elements[index + 1 :]:
            shared_width = min(first["x"] + first["width"], second["x"] + second["width"]) - max(first["x"], second["x"])
            shared_height = min(first["y"] + first["height"], second["y"] + second["height"]) - max(
                first["y"], second["y"]
            )
            if shared_width > TOUCHING_TOLERANCE_PX and shared_height > TOUCHING_TOLERANCE_PX:
                pairs.append((first, second))
    return pairs


def describe(element):
    if element["kind"] == "field":
        return f"{element.get('field', '')} field"
    return element.get("text") or element["kind"]
