from rest_framework import status
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import require_lab_permission
from apps.history.recording import record_event
from apps.items.models import FieldDefinition, ItemType
from apps.items.serializers import FieldDefinitionSerializer, ItemTypeSerializer


def item_types_in_lab(request):
    return ItemType.objects.filter(lab=request.user.lab).prefetch_related("field_definitions")


class ItemTypeListView(APIView):
    def get(self, request):
        return Response(ItemTypeSerializer(item_types_in_lab(request), many=True).data)

    def post(self, request):
        require_lab_permission(request, "items.manage_types")
        form = ItemTypeSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        item_type = form.save(lab=request.user.lab)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="settings.item_type_created",
            summary=f"Created item type “{item_type.name}”",
        )
        return Response(ItemTypeSerializer(item_type).data, status=status.HTTP_201_CREATED)


class ItemTypeDetailView(APIView):
    def patch(self, request, item_type_id):
        require_lab_permission(request, "items.manage_types")
        item_type = get_object_or_404(item_types_in_lab(request), pk=item_type_id)
        form = ItemTypeSerializer(item_type, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
        return Response(form.data)


class FieldDefinitionListView(APIView):
    """People who manage item types add optional fields to them. They are never required."""

    def post(self, request, item_type_id):
        require_lab_permission(request, "items.manage_types")
        item_type = get_object_or_404(item_types_in_lab(request), pk=item_type_id)
        form = FieldDefinitionSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        definition = form.save(item_type=item_type)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="settings.field_added",
            summary=f"Added field “{definition.label}” to {item_type.name}",
        )
        return Response(FieldDefinitionSerializer(definition).data, status=status.HTTP_201_CREATED)


class FieldDefinitionDetailView(APIView):
    def get_definition(self, request, item_type_id, field_id):
        return get_object_or_404(
            FieldDefinition, pk=field_id, item_type_id=item_type_id, item_type__lab=request.user.lab
        )

    def patch(self, request, item_type_id, field_id):
        require_lab_permission(request, "items.manage_types")
        form = FieldDefinitionSerializer(
            self.get_definition(request, item_type_id, field_id), data=request.data, partial=True
        )
        form.is_valid(raise_exception=True)
        form.save()
        return Response(form.data)

    def delete(self, request, item_type_id, field_id):
        require_lab_permission(request, "items.manage_types")
        # Removing the field hides it; values already saved on items are kept.
        self.get_definition(request, item_type_id, field_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
