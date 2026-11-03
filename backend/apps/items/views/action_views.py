"""Buttons on an item: move, take out, put back, used up, dispose, undo…"""

from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import (
    get_access_profile,
    get_visible_item,
    require_edit_permission,
    require_item_permission,
    require_storage_permission,
)
from apps.accounts.models import User
from apps.core.errors import LabFetchError
from apps.items.models import ItemStatus
from apps.items.services import custody
from apps.items.services.creation import split_into_aliquots
from apps.items.services.undo import UNDOABLE_EVENT_PERMISSIONS, find_undoable_event, undo_event
from apps.items.views.item_views import item_detail_response
from apps.items.views.references import find_storage_node


class ReasonSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")


class MoveSerializer(ReasonSerializer):
    storage_node = serializers.IntegerField(allow_null=True)
    slot_row = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)
    slot_column = serializers.IntegerField(required=False, allow_null=True, min_value=1, max_value=30)


class AmountSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=12, decimal_places=3, min_value=0)


class NewOwnerSerializer(serializers.Serializer):
    owner = serializers.IntegerField()


class AliquotSerializer(serializers.Serializer):
    how_many = serializers.IntegerField(min_value=1, max_value=200)
    storage_node = serializers.IntegerField()
    start_row = serializers.IntegerField(required=False, min_value=1, max_value=30, default=1)
    start_column = serializers.IntegerField(required=False, min_value=1, max_value=30, default=1)
    quantity_each = serializers.DecimalField(max_digits=12, decimal_places=3, required=False, allow_null=True)


def read_form(serializer_class, request):
    form = serializer_class(data=request.data)
    form.is_valid(raise_exception=True)
    return form.validated_data


class ItemActionView(APIView):
    """One URL per action, e.g. POST /api/items/12/take-out/."""

    def post(self, request, item_id, action):
        handler = getattr(self, f"do_{action.replace('-', '_')}", None)
        if handler is None:
            raise LabFetchError("Unknown action.", code="unknown_action", status_code=404)
        include_trashed = action == "restore"
        item = get_visible_item(request, item_id, include_trashed=include_trashed)
        handler(request, item)
        item.refresh_from_db()
        return item_detail_response(request, item)

    def do_move(self, request, item):
        submitted = read_form(MoveSerializer, request)
        require_item_permission(request, "items.move", item)
        destination = find_storage_node(request, submitted["storage_node"])
        if destination is not None:
            require_storage_permission(request, "items.move", destination)
        custody.move_item(
            item=item,
            actor=request.user,
            storage_node=destination,
            slot_row=submitted.get("slot_row"),
            slot_column=submitted.get("slot_column"),
            reason=submitted["reason"],
        )

    def do_take_out(self, request, item):
        require_item_permission(request, "items.use", item)
        custody.take_out(item=item, actor=request.user, reason=read_form(ReasonSerializer, request)["reason"])

    def do_put_back(self, request, item):
        require_item_permission(request, "items.use", item)
        custody.put_back(item=item, actor=request.user)

    def do_use_some(self, request, item):
        require_item_permission(request, "items.use", item)
        custody.use_some(item=item, actor=request.user, amount=read_form(AmountSerializer, request)["amount"])

    def do_used_up(self, request, item):
        require_item_permission(request, "items.use", item)
        custody.mark_used_up(
            item=item, actor=request.user, reason=read_form(ReasonSerializer, request)["reason"]
        )

    def do_dispose(self, request, item):
        require_item_permission(request, "items.dispose", item)
        custody.dispose(item=item, actor=request.user, reason=read_form(ReasonSerializer, request)["reason"])

    def do_bring_back(self, request, item):
        require_item_permission(request, "items.restore", item)
        custody.bring_back(item=item, actor=request.user, status=ItemStatus.IN_STORAGE)

    def do_change_owner(self, request, item):
        require_edit_permission(request, item)
        new_owner = User.objects.filter(
            lab=request.user.lab, pk=read_form(NewOwnerSerializer, request)["owner"]
        ).first()
        if new_owner is None:
            raise LabFetchError("Choose someone in this lab.", code="invalid_owner")
        custody.change_owner(item=item, actor=request.user, new_owner=new_owner)

    def do_trash(self, request, item):
        require_item_permission(request, "items.dispose", item)
        custody.move_to_trash(
            item=item, actor=request.user, reason=read_form(ReasonSerializer, request)["reason"]
        )

    def do_restore(self, request, item):
        require_item_permission(request, "items.restore", item)
        custody.restore_from_trash(item=item, actor=request.user)

    def do_undo(self, request, item):
        event = find_undoable_event(item, request.user)
        if event is None:
            raise LabFetchError("There's nothing of yours to undo here.", code="nothing_to_undo")
        require_item_permission(request, UNDOABLE_EVENT_PERMISSIONS[event.kind], item)
        undo_event(item=item, actor=request.user, event=event)


class AliquotView(APIView):
    def post(self, request, item_id):
        source_item = get_visible_item(request, item_id)
        submitted = read_form(AliquotSerializer, request)
        destination = find_storage_node(request, submitted["storage_node"])
        if not get_access_profile(request).can_on_placed_item(
            "items.add", storage_path=destination.path, item_type_id=source_item.item_type_id
        ):
            raise PermissionDenied("You can't add items in that box.")

        aliquots = split_into_aliquots(
            source_item=source_item,
            actor=request.user,
            how_many=submitted["how_many"],
            storage_node=destination,
            starting_slot=(submitted["start_row"], submitted["start_column"]),
            quantity_each=submitted.get("quantity_each"),
        )
        return Response({"created_ids": [aliquot.pk for aliquot in aliquots]}, status=status.HTTP_201_CREATED)
