from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from apps.accounts.serializers import UserSummarySerializer
from apps.items.models import FieldDefinition, Item, ItemType, Lot
from apps.storage.slots import slot_name


class FieldDefinitionSerializer(serializers.ModelSerializer):
    # How many items have a value in this field, so changes can be warned about.
    items_with_value = serializers.SerializerMethodField()

    class Meta:
        model = FieldDefinition
        fields = ["id", "key", "label", "kind", "choices", "sort_order", "items_with_value"]

    def get_items_with_value(self, definition):
        if "type_usage" not in self.context:
            return None  # Only shown to people who manage item types.
        usage = self.context["type_usage"].get(definition.item_type_id, {})
        return usage.get("values_by_key", {}).get(definition.key, 0)

    def validate_choices(self, choices):
        if not isinstance(choices, list) or len(choices) > 100:
            raise serializers.ValidationError("Choices must be a list of up to 100 options.")
        return [str(choice)[:100] for choice in choices]


class ItemTypeSerializer(serializers.ModelSerializer):
    field_definitions = FieldDefinitionSerializer(many=True, read_only=True)
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = ItemType
        fields = ["id", "name", "preset_key", "description", "field_definitions", "item_count"]
        read_only_fields = ["preset_key"]

    def get_item_count(self, item_type):
        if "type_usage" not in self.context:
            return None  # Only shown to people who manage item types.
        return self.context["type_usage"].get(item_type.pk, {}).get("item_count", 0)


class LotSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lot
        fields = ["id", "lot_number", "vendor", "catalog_number", "expiry_date"]


class LocationSerializer(serializers.Serializer):
    """Where an item is, as the breadcrumb people read: Freezer 3 › Rack B › Box 7 › A4."""

    def to_representation(self, item):
        node = item.storage_node
        if node is None:
            return None
        ancestor_names = self.context.get("ancestor_names", {})
        breadcrumb = [ancestor_names.get(ancestor_id, "…") for ancestor_id in node.ancestor_ids]
        return {
            "storage_node_id": node.pk,
            "storage_node_name": node.name,
            "breadcrumb": [*breadcrumb, node.name],
            "slot_row": item.slot_row,
            "slot_column": item.slot_column,
            "slot_name": slot_name(node, item.slot_row, item.slot_column),
        }


class ItemListSerializer(serializers.ModelSerializer):
    item_type_name = serializers.CharField(source="item_type.name", default=None, read_only=True)
    item_type_preset = serializers.CharField(source="item_type.preset_key", default="", read_only=True)
    expiry_state = serializers.SerializerMethodField()
    owner_name = serializers.CharField(source="owner.display_name", read_only=True)
    location = LocationSerializer(source="*", read_only=True)

    class Meta:
        model = Item
        fields = [
            "id",
            "short_id",
            "name",
            "item_type",
            "item_type_name",
            "status",
            "owner",
            "owner_name",
            "location",
            "concentration",
            "quantity",
            "quantity_unit",
            "expiry_date",
            "visibility",
            "item_type_preset",
            "expiry_state",
        ]

    def get_expiry_state(self, item):
        """ "expired", "expiring" (within the lab's warning window) or None."""
        if item.expiry_date is None:
            return None
        # Looked up once per list, not once per item.
        if not hasattr(self, "_expiry_warning_days"):
            self._expiry_warning_days = item.lab.expiry_warning_days
        today = timezone.localdate()
        if item.expiry_date < today:
            return "expired"
        if item.expiry_date <= today + timedelta(days=self._expiry_warning_days):
            return "expiring"
        return None


class ItemDetailSerializer(ItemListSerializer):
    owner_details = UserSummarySerializer(source="owner", read_only=True)
    lot_details = LotSerializer(source="lot", read_only=True)
    aliases = serializers.SerializerMethodField()
    visible_group_ids = serializers.PrimaryKeyRelatedField(source="visible_groups", many=True, read_only=True)
    made_from_details = serializers.SerializerMethodField()
    is_low_on_stock = serializers.BooleanField(read_only=True)

    class Meta(ItemListSerializer.Meta):
        fields = [
            *ItemListSerializer.Meta.fields,
            "owner_details",
            "external_barcode",
            "shares_slot",
            "low_stock_threshold",
            "is_low_on_stock",
            "lot",
            "lot_details",
            "made_from",
            "made_from_details",
            "is_aliquot",
            "notes",
            "field_values",
            "aliases",
            "visible_group_ids",
            "created_at",
            "updated_at",
            "deleted_at",
        ]

    def get_aliases(self, item):
        return [alias.text for alias in item.aliases.all()]

    def get_made_from_details(self, item):
        # Only the name and ID; access to the parent is checked when it's opened.
        if item.made_from_id is None:
            return None
        return {"id": item.made_from_id, "short_id": item.made_from.short_id}


class ItemWriteSerializer(serializers.Serializer):
    """What a person can send when adding or editing an item. Everything but the name is optional."""

    name = serializers.CharField(max_length=200)
    item_type = serializers.IntegerField(required=False, allow_null=True)
    storage_node = serializers.IntegerField(required=False, allow_null=True)
    slot_row = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)
    slot_column = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)
    shares_slot = serializers.BooleanField(required=False)
    external_barcode = serializers.CharField(max_length=120, required=False, allow_blank=True)
    concentration = serializers.CharField(max_length=60, required=False, allow_blank=True)
    quantity = serializers.DecimalField(
        max_digits=12, decimal_places=3, required=False, allow_null=True, min_value=0
    )
    quantity_unit = serializers.CharField(max_length=20, required=False, allow_blank=True)
    low_stock_threshold = serializers.DecimalField(
        max_digits=12, decimal_places=3, required=False, allow_null=True, min_value=0
    )
    expiry_date = serializers.DateField(required=False, allow_null=True)
    lot_number = serializers.CharField(max_length=100, required=False, allow_blank=True)
    lot_vendor = serializers.CharField(max_length=150, required=False, allow_blank=True)
    made_from = serializers.IntegerField(required=False, allow_null=True)
    notes = serializers.CharField(max_length=10000, required=False, allow_blank=True)
    field_values = serializers.DictField(
        child=serializers.CharField(max_length=2000, allow_blank=True), required=False
    )
    aliases = serializers.ListField(
        child=serializers.CharField(max_length=200), required=False, max_length=50
    )
    visibility = serializers.ChoiceField(choices=["organization", "groups", "private"], required=False)
    visible_group_ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=50)
