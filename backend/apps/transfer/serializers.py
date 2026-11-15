from rest_framework import serializers

from apps.transfer.importing.column_matching import IMPORT_TARGETS
from apps.transfer.models import ImportJob


class ImportJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImportJob
        fields = [
            "id",
            "file_name",
            "status",
            "headers",
            "column_mapping",
            "target_storage_node",
            "created_item_ids",
            "created_at",
            "saved_at",
            "undone_at",
        ]


class ImportUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
    target_storage_node = serializers.IntegerField(required=False, allow_null=True)


class ImportMappingSerializer(serializers.Serializer):
    column_mapping = serializers.DictField(child=serializers.ChoiceField(choices=list(IMPORT_TARGETS)))
    target_storage_node = serializers.IntegerField(required=False, allow_null=True)

    def validate_column_mapping(self, column_mapping):
        if not all(key.isdigit() for key in column_mapping):
            raise serializers.ValidationError("Columns are numbered from 0.")
        targets = list(column_mapping.values())
        if len(targets) != len(set(targets)):
            raise serializers.ValidationError("Each field can only come from one column.")
        if "name" not in targets:
            raise serializers.ValidationError("Choose which column holds the name.")
        return column_mapping
