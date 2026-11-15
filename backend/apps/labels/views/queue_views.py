"""The label queue: add from anywhere, then print everything at once on the Label queue page."""

from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import require_permission_anywhere
from apps.labels.pdf.label_content import describe_item_location
from apps.labels.queue import MAXIMUM_QUEUE_LENGTH, add_to_queue, queue_entries, queued_records


class AddToQueueSerializer(serializers.Serializer):
    item_ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=MAXIMUM_QUEUE_LENGTH)
    storage_node_ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=500)
    whole_box = serializers.IntegerField(required=False, help_text="Every item in this box.")


class EntryIdsSerializer(serializers.Serializer):
    entry_ids = serializers.ListField(child=serializers.IntegerField(), max_length=MAXIMUM_QUEUE_LENGTH)


def describe_queue(request, added_entries=()):
    entries = []
    for entry, item, node in queued_records(request):
        if item:
            entries.append(
                {
                    "id": entry.pk,
                    "kind": "item",
                    "item_id": item.pk,
                    "name": item.name,
                    "short_id": item.short_id,
                    "place": describe_item_location(item),
                }
            )
        else:
            entries.append(
                {
                    "id": entry.pk,
                    "kind": "storage",
                    "storage_node_id": node.pk,
                    "name": node.name,
                    "short_id": node.short_id,
                    "place": node.parent.name if node.parent else "",
                }
            )
    return {"entries": entries, "count": len(entries), "added_entry_ids": [entry.pk for entry in added_entries]}


class LabelQueueView(APIView):
    def get(self, request):
        return Response(describe_queue(request))

    def post(self, request):
        require_permission_anywhere(request, "labels.print")
        form = AddToQueueSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        added = add_to_queue(request, **form.validated_data)
        return Response(describe_queue(request, added), status=status.HTTP_201_CREATED)


class LabelQueueRemoveView(APIView):
    """POST {entry_ids}: takes these out of the queue (after printing, or by mistake)."""

    def post(self, request):
        form = EntryIdsSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        queue_entries(request).filter(pk__in=form.validated_data["entry_ids"]).delete()
        return Response(describe_queue(request))


class LabelQueueClearView(APIView):
    def post(self, request):
        queue_entries(request).delete()
        return Response(describe_queue(request))
