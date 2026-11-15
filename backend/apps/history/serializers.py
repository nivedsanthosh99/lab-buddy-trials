from rest_framework import serializers

from apps.history.models import Event


class EventSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.display_name", default=None, read_only=True)

    class Meta:
        model = Event
        fields = [
            "id",
            "kind",
            "summary",
            "reason",
            "actor",
            "actor_name",
            "item",
            "storage_node",
            "details",
            "created_at",
        ]
