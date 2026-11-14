"""Item types and their extra fields.

Changes here reach every item of the type, for everyone in the lab, so:
each change is logged; a field can't change kind once items hold values in
it; a choice still in use can't be taken away; and removing a field that
items have values in needs its name typed back as confirmation.
"""

from rest_framework import status
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import get_access_profile, require_lab_permission
from apps.core.errors import LabFetchError
from apps.history.recording import record_event
from apps.items.models import FieldDefinition, ItemType
from apps.items.serializers import FieldDefinitionSerializer, ItemTypeSerializer
from apps.items.services.type_usage import choices_in_use, item_type_usage, items_with_value


def item_types_in_lab(request):
    return ItemType.objects.filter(lab=request.user.lab).prefetch_related("field_definitions")


def usage_context(request):
    """Usage counts include private items, so only people who manage item types see them."""
    if not get_access_profile(request).has_lab_permission("items.manage_types"):
        return {}
    return {"type_usage": item_type_usage(request.user.lab)}


def log_change(request, kind, summary):
    record_event(lab=request.user.lab, actor=request.user, kind=kind, summary=summary)


class ItemTypeListView(APIView):
    def get(self, request):
        return Response(ItemTypeSerializer(item_types_in_lab(request), many=True, context=usage_context(request)).data)

    def post(self, request):
        require_lab_permission(request, "items.manage_types")
        form = ItemTypeSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        item_type = form.save(lab=request.user.lab)
        log_change(request, "settings.item_type_created", f"Created item type “{item_type.name}”")
        return Response(ItemTypeSerializer(item_type).data, status=status.HTTP_201_CREATED)


class ItemTypeDetailView(APIView):
    def patch(self, request, item_type_id):
        require_lab_permission(request, "items.manage_types")
        item_type = get_object_or_404(item_types_in_lab(request), pk=item_type_id)
        old_name = item_type.name
        form = ItemTypeSerializer(item_type, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
        if item_type.name != old_name:
            log_change(request, "settings.item_type_changed", f"Renamed item type “{old_name}” to “{item_type.name}”")
        return Response(ItemTypeSerializer(item_type, context=usage_context(request)).data)


class FieldDefinitionListView(APIView):
    """People who manage item types add optional fields to them. They are never required."""

    def post(self, request, item_type_id):
        require_lab_permission(request, "items.manage_types")
        item_type = get_object_or_404(item_types_in_lab(request), pk=item_type_id)
        form = FieldDefinitionSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        definition = form.save(item_type=item_type)
        log_change(request, "settings.field_added", f"Added field “{definition.label}” to {item_type.name}")
        return Response(FieldDefinitionSerializer(definition).data, status=status.HTTP_201_CREATED)


class FieldDefinitionDetailView(APIView):
    def get_definition(self, request, item_type_id, field_id):
        return get_object_or_404(
            FieldDefinition.objects.select_related("item_type"),
            pk=field_id,
            item_type_id=item_type_id,
            item_type__lab=request.user.lab,
        )

    def patch(self, request, item_type_id, field_id):
        require_lab_permission(request, "items.manage_types")
        definition = self.get_definition(request, item_type_id, field_id)
        form = FieldDefinitionSerializer(definition, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        changes = form.validated_data
        if "key" in changes and changes["key"] != definition.key:
            raise LabFetchError("A field's key can't change; its saved values are stored under it.", code="field_key_fixed")

        in_use = items_with_value(definition.item_type, definition.key)
        if "kind" in changes and changes["kind"] != definition.kind and in_use:
            raise LabFetchError(
                f"{in_use} items have a value in “{definition.label}”, so its kind can't change: "
                "their values might no longer fit. Add a new field instead.",
                code="field_kind_in_use",
            )
        if "choices" in changes:
            dropped = set(definition.choices) - set(changes["choices"])
            still_used = choices_in_use(definition.item_type, definition.key, dropped)
            if still_used:
                raise LabFetchError(
                    f"Some items still use {', '.join(f'“{choice}”' for choice in sorted(still_used))}. "
                    "Change those items first, then remove the choice.",
                    code="choice_in_use",
                )

        old_label = definition.label
        form.save()
        log_change(
            request,
            "settings.field_changed",
            f"Changed field “{old_label}” of {definition.item_type.name}"
            + (f" (now “{definition.label}”)" if definition.label != old_label else ""),
        )
        return Response(FieldDefinitionSerializer(definition, context=usage_context(request)).data)

    def delete(self, request, item_type_id, field_id):
        require_lab_permission(request, "items.manage_types")
        definition = self.get_definition(request, item_type_id, field_id)
        in_use = items_with_value(definition.item_type, definition.key)
        # Items with values in it: the person must type the field's name back.
        if in_use and request.query_params.get("confirm", "").strip() != definition.label:
            raise LabFetchError(
                f"{in_use} items have a value in “{definition.label}”. Type the field's name to confirm.",
                code="confirmation_needed",
            )
        # The field is hidden; values already saved on items are kept, and come
        # back if a field with the same name is added again.
        definition.delete()
        log_change(
            request,
            "settings.field_removed",
            f"Removed field “{definition.label}” from {definition.item_type.name}"
            + (f" ({in_use} items had a value; the values are kept)" if in_use else ""),
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
