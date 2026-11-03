from decimal import Decimal

from rest_framework import serializers

from apps.labels.models import LABEL_FIELDS, LabelTemplate

MAXIMUM_LABELS_PER_PRINT = 2000


class LabelTemplateSerializer(serializers.ModelSerializer):
    fields = serializers.ListField(
        child=serializers.ChoiceField(choices=LABEL_FIELDS), max_length=len(LABEL_FIELDS)
    )

    class Meta:
        model = LabelTemplate
        fields = [
            "id",
            "name",
            "built_in_key",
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
            "fields",
            "include_qr_code",
            "font_size_pt",
            "labels_per_page",
        ]
        read_only_fields = ["built_in_key", "labels_per_page"]

    def validate(self, submitted):
        def value(field_name):
            return Decimal(submitted.get(field_name, getattr(self.instance, field_name, 0) or 0))

        for field_name in ["label_width_mm", "label_height_mm", "page_width_mm", "page_height_mm"]:
            if not Decimal(1) <= value(field_name) <= Decimal(1000):
                raise serializers.ValidationError({field_name: "Must be between 1 and 1000 mm."})
        if not 1 <= int(value("columns")) <= 50 or not 1 <= int(value("rows")) <= 100:
            raise serializers.ValidationError("Use 1–50 columns and 1–100 rows.")
        if not Decimal(3) <= value("font_size_pt") <= Decimal(36):
            raise serializers.ValidationError({"font_size_pt": "Use a font size between 3 and 36."})
        return submitted


class PrintRequestSerializer(serializers.Serializer):
    template = serializers.IntegerField()
    item_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, max_length=MAXIMUM_LABELS_PER_PRINT
    )
    whole_box = serializers.IntegerField(required=False, help_text="Print every item in this box.")
    storage_node_ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=500)
    copies = serializers.IntegerField(default=1, min_value=1, max_value=20)
    skip_first = serializers.IntegerField(default=0, min_value=0, max_value=1000)
