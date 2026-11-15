from rest_framework import serializers

from apps.scanning.models import PendingScan, PublicLink


class PendingScanSerializer(serializers.ModelSerializer):
    scanned_by_name = serializers.CharField(source="scanned_by.display_name", read_only=True)
    storage_node_name = serializers.CharField(source="storage_node.name", default=None, read_only=True)

    class Meta:
        model = PendingScan
        fields = [
            "id",
            "scanned_text",
            "scanned_by",
            "scanned_by_name",
            "storage_node",
            "storage_node_name",
            "slot_row",
            "slot_column",
            "note",
            "created_at",
            "resolved_item",
            "resolved_at",
        ]
        read_only_fields = ["scanned_by", "created_at", "resolved_item", "resolved_at"]


class NewPendingScanSerializer(serializers.Serializer):
    scanned_text = serializers.CharField(max_length=200)
    storage_node = serializers.IntegerField(required=False, allow_null=True)
    slot_row = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)
    slot_column = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)
    note = serializers.CharField(max_length=300, required=False, allow_blank=True)


class PublicLinkSerializer(serializers.ModelSerializer):
    shown_fields = serializers.ListField(
        child=serializers.ChoiceField(choices=PublicLink.SHAREABLE_FIELDS), max_length=10
    )
    is_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = PublicLink
        fields = ["id", "token", "shown_fields", "expires_at", "revoked_at", "is_active", "created_at"]
        read_only_fields = ["token", "revoked_at", "created_at"]
