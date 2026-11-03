from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import get_access_profile
from apps.items.services.creation import MAXIMUM_ITEMS_AT_ONCE, fill_box_from_names
from apps.items.views.references import find_item_type, find_storage_node


class FillBoxSerializer(serializers.Serializer):
    storage_node = serializers.IntegerField()
    names = serializers.ListField(
        child=serializers.CharField(max_length=200, allow_blank=True), max_length=MAXIMUM_ITEMS_AT_ONCE
    )
    start_row = serializers.IntegerField(required=False, min_value=1, max_value=30, default=1)
    start_column = serializers.IntegerField(required=False, min_value=1, max_value=30, default=1)
    item_type = serializers.IntegerField(required=False, allow_null=True)
    concentration = serializers.CharField(max_length=60, required=False, allow_blank=True)


class FillBoxView(APIView):
    """Paste a column of names; they fill the box's free slots in order."""

    def post(self, request):
        form = FillBoxSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        submitted = form.validated_data
        storage_node = find_storage_node(request, submitted["storage_node"])
        item_type = find_item_type(request, submitted.get("item_type")) or storage_node.usual_item_type

        if not get_access_profile(request).can_on_placed_item(
            "items.add", storage_path=storage_node.path, item_type_id=item_type.pk if item_type else None
        ):
            raise PermissionDenied("You can't add items in this box.")

        created_items = fill_box_from_names(
            lab=request.user.lab,
            actor=request.user,
            storage_node=storage_node,
            names=submitted["names"],
            starting_slot=(submitted["start_row"], submitted["start_column"]),
            item_type=item_type,
            concentration=submitted.get("concentration", ""),
        )
        return Response({"created_ids": [item.pk for item in created_items]}, status=status.HTTP_201_CREATED)
