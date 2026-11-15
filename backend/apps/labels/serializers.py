from decimal import Decimal

from rest_framework import serializers

from apps.labels.elements import PIXELS_PER_MM, clean_elements
from apps.labels.models import LabelTemplate
from apps.labels.stock_library import SHAPES, STOCKS_BY_KEY

MAXIMUM_LABELS_PER_PRINT = 2000


class LabelTemplateSerializer(serializers.ModelSerializer):
    elements = serializers.JSONField()
    shape = serializers.ChoiceField(choices=SHAPES, default="rect")

    class Meta:
        model = LabelTemplate
        fields = [
            "id",
            "name",
            "built_in_key",
            "stock_key",
            "shape",
            "printable_width_mm",
            "elements",
            "printer_dpi",
            "version",
            "layout",
            "label_width_mm",
            "label_height_mm",
            "page_width_mm",
            "page_height_mm",
            "columns",
            "rows",
            "margin_top_mm",
            "margin_left_mm",
            "gap_horizontal_mm",
            "gap_vertical_mm",
            "labels_per_page",
        ]
        read_only_fields = ["built_in_key", "version", "labels_per_page"]

    def validate_elements(self, elements):
        return clean_elements(elements)

    def validate_stock_key(self, stock_key):
        if stock_key and stock_key not in STOCKS_BY_KEY:
            raise serializers.ValidationError("Unknown label size.")
        return stock_key

    def validate(self, submitted):
        def value(field_name):
            return Decimal(str(submitted.get(field_name, getattr(self.instance, field_name, 0) or 0)))

        for field_name in ["label_width_mm", "label_height_mm", "page_width_mm", "page_height_mm"]:
            if not Decimal(3) <= value(field_name) <= Decimal(1000):
                raise serializers.ValidationError({field_name: "Must be between 3 and 1000 mm."})
        if not 1 <= int(value("columns")) <= 50 or not 1 <= int(value("rows")) <= 100:
            raise serializers.ValidationError("Use 1–50 labels across and 1–100 down.")

        shape = submitted.get("shape", getattr(self.instance, "shape", "rect"))
        printable = submitted.get("printable_width_mm", getattr(self.instance, "printable_width_mm", None))
        if shape == "wrap" and (
            printable is None or not Decimal(1) <= Decimal(str(printable)) < value("label_width_mm")
        ):
            raise serializers.ValidationError(
                {"printable_width_mm": "A wrap label needs a printable part narrower than the whole label."}
            )

        # Every element must sit on the label (the designer keeps them inside too).
        label_width_px = float(value("label_width_mm")) * PIXELS_PER_MM
        label_height_px = float(value("label_height_mm")) * PIXELS_PER_MM
        for element in submitted.get("elements", []):
            if (
                element["x"] + element["width"] > label_width_px + 0.5
                or element["y"] + element["height"] > label_height_px + 0.5
            ):
                raise serializers.ValidationError(
                    {"elements": "An element sticks out of the label. Move it inside or make it smaller."}
                )
        return submitted


class PrintRequestSerializer(serializers.Serializer):
    template = serializers.IntegerField()
    item_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, max_length=MAXIMUM_LABELS_PER_PRINT
    )
    whole_box = serializers.IntegerField(required=False, help_text="Print every item in this box.")
    storage_node_ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=500)
    from_queue = serializers.BooleanField(default=False, help_text="Print everything in the person's label queue.")
    copies = serializers.IntegerField(default=1, min_value=1, max_value=20)
    skip_first = serializers.IntegerField(default=0, min_value=0, max_value=1000)
