from django.db import transaction
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import (
    get_access_profile,
    get_visible_item,
    require_edit_permission,
    visible_items,
)
from apps.history.models import Event
from apps.history.recording import record_event
from apps.history.serializers import EventSerializer
from apps.items.serializers import ItemDetailSerializer, ItemListSerializer, ItemWriteSerializer
from apps.items.services.creation import create_item, set_aliases
from apps.items.services.field_values import clean_field_values
from apps.items.services.filtering import facet_counts, filter_items, sort_items
from apps.items.services.lots import find_or_create_lot
from apps.items.services.normalising import refresh_search_text
from apps.items.services.placement import check_placement
from apps.items.services.search import suggest_similar_names
from apps.items.views.references import (
    ancestor_names_for,
    find_groups,
    find_item_type,
    find_made_from,
    find_storage_node,
)

# Fields a person may change directly with "edit". Location, status and
# owner change only through their own actions, so history stays correct.
DIRECTLY_EDITABLE_FIELDS = [
    "name",
    "external_barcode",
    "concentration",
    "quantity",
    "quantity_unit",
    "low_stock_threshold",
    "expiry_date",
    "notes",
    "shares_slot",
]


def item_detail_response(request, item, status_code=status.HTTP_200_OK):
    context = {"ancestor_names": ancestor_names_for([item])}
    return Response(ItemDetailSerializer(item, context=context).data, status=status_code)


class ItemListView(ListAPIView):
    """Items the user can see, with search and filters."""

    serializer_class = ItemListSerializer

    def get_queryset(self):
        parameters = self.request.query_params
        items = visible_items(self.request).select_related("storage_node", "item_type", "owner")

        items = filter_items(items, parameters, self.request.user)
        return sort_items(items, parameters.get("sort"))

    def list(self, request, *args, **kwargs):
        page = self.paginate_queryset(self.get_queryset())
        context = {"ancestor_names": ancestor_names_for(page)}
        response = self.get_paginated_response(ItemListSerializer(page, many=True, context=context).data)
        if request.query_params.get("facets") == "true":
            response.data["facets"] = facet_counts(visible_items(request), request.query_params, request.user)
        if request.query_params.get("q") and not page:
            response.data["suggestions"] = suggest_similar_names(
                visible_items(request), request.query_params["q"]
            )
        return response


class ItemCreateView(APIView):
    def post(self, request):
        form = ItemWriteSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        submitted = form.validated_data

        item_type = find_item_type(request, submitted.pop("item_type", None))
        storage_node = find_storage_node(request, submitted.pop("storage_node", None))
        made_from = find_made_from(request, submitted.pop("made_from", None))
        visible_groups = find_groups(request, submitted.pop("visible_group_ids", []))
        chosen_visibility = submitted.pop("visibility", None)

        profile = get_access_profile(request)
        storage_path = storage_node.path if storage_node else None
        effective_type_id = (
            item_type.pk if item_type else (storage_node.usual_item_type_id if storage_node else None)
        )
        if not profile.can_on_placed_item(
            "items.add", storage_path=storage_path, item_type_id=effective_type_id
        ):
            raise PermissionDenied("You can't add items here.")

        with transaction.atomic():
            item = create_item(
                lab=request.user.lab,
                actor=request.user,
                item_type=item_type,
                storage_node=storage_node,
                made_from=made_from,
                **submitted,
            )
            if chosen_visibility:
                item.visibility = chosen_visibility
                item.save(update_fields=["visibility"])
                item.visible_groups.set(visible_groups)
        return item_detail_response(request, item, status.HTTP_201_CREATED)


class ItemDetailView(APIView):
    def get(self, request, item_id):
        item = get_visible_item(request, item_id, include_trashed=True)
        profile = get_access_profile(request)
        if not profile.visibility_allows_without_admin_override(item):
            # Admins may open private items in an emergency, but it's logged.
            record_event(
                lab=item.lab,
                actor=request.user,
                kind="access.private_item_opened",
                item=item,
                summary="Opened a private item as an admin",
            )
        return item_detail_response(request, item)

    def patch(self, request, item_id):
        item = get_visible_item(request, item_id)
        require_edit_permission(request, item)
        form = ItemWriteSerializer(data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        submitted = form.validated_data

        with transaction.atomic():
            changed_fields = self.apply_changes(request, item, submitted)
            record_event(
                lab=item.lab,
                actor=request.user,
                kind="item.edited",
                item=item,
                summary="Edited " + ", ".join(field.replace("_", " ") for field in changed_fields)
                if changed_fields
                else "Edited",
                details={"changed_fields": changed_fields},
            )
        item.refresh_from_db()
        return item_detail_response(request, item)

    def apply_changes(self, request, item, submitted):
        changed_fields = []
        for field_name in DIRECTLY_EDITABLE_FIELDS:
            if field_name in submitted and getattr(item, field_name) != submitted[field_name]:
                setattr(item, field_name, submitted[field_name])
                changed_fields.append(field_name)

        if "item_type" in submitted:
            item.item_type = find_item_type(request, submitted["item_type"])
            changed_fields.append("item_type")
        if "field_values" in submitted or "item_type" in submitted:
            item.field_values = clean_field_values(
                item.item_type, submitted.get("field_values", item.field_values)
            )
            changed_fields.append("field_values")
        if "lot_number" in submitted:
            item.lot = find_or_create_lot(
                lab=item.lab, lot_number=submitted["lot_number"], vendor=submitted.get("lot_vendor", "")
            )
            changed_fields.append("lot")
        if "made_from" in submitted:
            made_from = find_made_from(request, submitted["made_from"])
            if made_from and made_from.pk == item.pk:
                raise PermissionDenied("An item can't be made from itself.")
            item.made_from = made_from
            changed_fields.append("made_from")
        if "visibility" in submitted:
            item.visibility = submitted["visibility"]
            item.visible_groups.set(find_groups(request, submitted.get("visible_group_ids", [])))
            changed_fields.append("visibility")
        if "shares_slot" in changed_fields and not item.shares_slot:
            check_placement(item.storage_node, item.slot_row, item.slot_column, ignoring_item=item)

        item.save()
        if "aliases" in submitted:
            set_aliases(item, submitted["aliases"])
            changed_fields.append("aliases")
        refresh_search_text(item)
        return sorted(set(changed_fields))


class ItemHistoryView(APIView):
    def get(self, request, item_id):
        item = get_visible_item(request, item_id, include_trashed=True)
        events = Event.objects.filter(item=item).select_related("actor")[:200]
        return Response(EventSerializer(events, many=True).data)


class ItemRelativesView(APIView):
    """What an item was made from, and what was made from it (only visible ones)."""

    def get(self, request, item_id):
        item = get_visible_item(request, item_id, include_trashed=True)
        made_into = visible_items(request).filter(made_from=item).select_related("storage_node")
        made_from = visible_items(request).filter(pk=item.made_from_id).select_related("storage_node")
        context = {"ancestor_names": ancestor_names_for([*made_into, *made_from])}
        return Response(
            {
                "made_from": ItemListSerializer(made_from, many=True, context=context).data,
                "made_into": ItemListSerializer(made_into, many=True, context=context).data,
            }
        )
