from rest_framework import serializers

from apps.storage.models import SlotNaming, StorageKind, StorageNode
from apps.storage.starter_templates import BOX_SIZES, STARTER_TEMPLATES

ACCESS_FULL = "full"
ACCESS_NAVIGATION_ONLY = "navigation_only"  # An ancestor shown only so people can find their way.
ACCESS_PRIVATE_PLACEHOLDER = "private_placeholder"  # "Private box (3 items)".


class StorageNodeSerializer(serializers.ModelSerializer):
    capacity = serializers.IntegerField(read_only=True)
    item_count = serializers.SerializerMethodField()
    visible_group_ids = serializers.PrimaryKeyRelatedField(source="visible_groups", many=True, read_only=True)
    access = serializers.SerializerMethodField()

    class Meta:
        model = StorageNode
        fields = [
            "id",
            "parent",
            "name",
            "kind",
            "short_id",
            "temperature_label",
            "notes",
            "sort_order",
            "rows",
            "columns",
            "slot_naming",
            "capacity",
            "usual_item_type",
            "owner_group",
            "visibility",
            "visible_group_ids",
            "depth",
            "item_count",
            "access",
        ]
        read_only_fields = ["short_id", "depth", "visibility"]

    def get_item_count(self, node):
        return self.context.get("item_counts", {}).get(node.pk, 0)

    def get_access(self, node):
        return ACCESS_FULL


def describe_hidden_node(node, access, item_counts):
    """The little that may be shown about storage the user can't open."""
    is_placeholder = access == ACCESS_PRIVATE_PLACEHOLDER
    return {
        "id": node.pk,
        "parent": node.parent_id,
        "name": f"Private {node.get_kind_display().split(' ')[0].lower()}" if is_placeholder else node.name,
        "kind": node.kind,
        "depth": node.depth,
        "sort_order": node.sort_order,
        "item_count": item_counts.get(node.pk, 0) if is_placeholder else None,
        "access": access,
    }


class StorageNodeCreateSerializer(serializers.Serializer):
    parent = serializers.IntegerField(required=False, allow_null=True)
    name = serializers.CharField(max_length=150)
    kind = serializers.ChoiceField(choices=StorageKind.choices)
    temperature_label = serializers.CharField(max_length=40, required=False, allow_blank=True)
    notes = serializers.CharField(max_length=5000, required=False, allow_blank=True)
    rows = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)
    columns = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)
    slot_naming = serializers.ChoiceField(choices=SlotNaming.choices, required=False)
    usual_item_type = serializers.IntegerField(required=False, allow_null=True)
    sort_order = serializers.IntegerField(required=False, min_value=0, max_value=100000)


class StorageNodeUpdateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150, required=False)
    temperature_label = serializers.CharField(max_length=40, required=False, allow_blank=True)
    notes = serializers.CharField(max_length=5000, required=False, allow_blank=True)
    rows = serializers.IntegerField(required=False, min_value=1, max_value=30)
    columns = serializers.IntegerField(required=False, min_value=1, max_value=30)
    slot_naming = serializers.ChoiceField(choices=SlotNaming.choices, required=False)
    usual_item_type = serializers.IntegerField(required=False, allow_null=True)
    owner_group = serializers.IntegerField(required=False, allow_null=True)
    sort_order = serializers.IntegerField(required=False, min_value=0, max_value=100000)


class VisibilitySerializer(serializers.Serializer):
    visibility = serializers.ChoiceField(choices=["organization", "groups", "private"])
    visible_group_ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=50)
    include_contents = serializers.BooleanField(default=True)


class MoveNodeSerializer(serializers.Serializer):
    parent = serializers.IntegerField(allow_null=True)


class StarterTemplateSerializer(serializers.Serializer):
    template_key = serializers.ChoiceField(choices=list(STARTER_TEMPLATES))
    name = serializers.CharField(max_length=150)
    parent = serializers.IntegerField(required=False, allow_null=True)


class AddBoxesSerializer(serializers.Serializer):
    count = serializers.IntegerField(min_value=1, max_value=100)
    name_pattern = serializers.CharField(max_length=100, default="Box {number}")
    box_size = serializers.ChoiceField(choices=[*BOX_SIZES, "custom"], default="9x9")
    rows = serializers.IntegerField(required=False, min_value=1, max_value=30)
    columns = serializers.IntegerField(required=False, min_value=1, max_value=30)
    first_number = serializers.IntegerField(default=1, min_value=0, max_value=100000)
    usual_item_type = serializers.IntegerField(required=False, allow_null=True)

    def validate_name_pattern(self, pattern):
        # Only these placeholders are allowed, so the pattern can't reach anything else.
        allowed_pattern = pattern.replace("{number}", "").replace("{letter}", "")
        if "{" in allowed_pattern or "}" in allowed_pattern:
            raise serializers.ValidationError("Use {number} or {letter} as the only placeholders.")
        return pattern
