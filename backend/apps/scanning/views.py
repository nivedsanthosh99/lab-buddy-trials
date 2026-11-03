from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.generics import ListAPIView, get_object_or_404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import (
    get_access_profile,
    get_visible_item,
    require_edit_permission,
    require_permission_anywhere,
)
from apps.core.errors import LabFetchError
from apps.core.throttles import PublicLinkThrottle
from apps.history.recording import record_event
from apps.items.views.references import find_storage_node
from apps.scanning.models import PendingScan, PublicLink
from apps.scanning.resolving import resolve_scan
from apps.scanning.serializers import NewPendingScanSerializer, PendingScanSerializer, PublicLinkSerializer


class ResolveScanView(APIView):
    """GET /api/scan/resolve/?code=… → what to open for a scanned code."""

    def get(self, request):
        result = resolve_scan(request, request.query_params.get("code", "")[:300])
        return Response(
            {"kind": result.kind, "id": result.record_id, "owning_group_name": result.owning_group_name}
        )


def pending_scans_for(request):
    scans = PendingScan.objects.filter(lab=request.user.lab, resolved_at__isnull=True)
    if get_access_profile(request).has_lab_permission("items.edit_any"):
        return scans
    return scans.filter(scanned_by=request.user)


class PendingScanListView(ListAPIView):
    serializer_class = PendingScanSerializer

    def get_queryset(self):
        return pending_scans_for(self.request).select_related("scanned_by", "storage_node")

    def post(self, request):
        require_permission_anywhere(request, "items.add")
        form = NewPendingScanSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        submitted = form.validated_data
        scan = PendingScan.objects.create(
            lab=request.user.lab,
            scanned_by=request.user,
            scanned_text=submitted["scanned_text"].strip(),
            storage_node=find_storage_node(request, submitted.get("storage_node")),
            slot_row=submitted.get("slot_row"),
            slot_column=submitted.get("slot_column"),
            note=submitted.get("note", ""),
        )
        return Response(PendingScanSerializer(scan).data, status=status.HTTP_201_CREATED)


class ResolvePendingScanSerializer(serializers.Serializer):
    item = serializers.IntegerField(required=False, allow_null=True)


class PendingScanResolveView(APIView):
    """Marks a pending scan as done, linked to the item created for it (or dismissed)."""

    def post(self, request, scan_id):
        scan = get_object_or_404(pending_scans_for(request), pk=scan_id)
        form = ResolvePendingScanSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        item_id = form.validated_data.get("item")
        scan.resolved_item = get_visible_item(request, item_id) if item_id else None
        scan.resolved_at = timezone.now()
        scan.save(update_fields=["resolved_item", "resolved_at"])
        return Response(PendingScanSerializer(scan).data)


class PublicLinkListView(APIView):
    """Public links for one item. Creating one needs permission to edit the item."""

    def get(self, request, item_id):
        item = get_visible_item(request, item_id)
        return Response(PublicLinkSerializer(item.public_links.order_by("-created_at"), many=True).data)

    def post(self, request, item_id):
        item = get_visible_item(request, item_id)
        require_edit_permission(request, item)
        form = PublicLinkSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        public_link = form.save(lab=item.lab, item=item, created_by=request.user)
        record_event(
            lab=item.lab,
            actor=request.user,
            kind="access.public_link_created",
            item=item,
            summary="Created a public link",
            details={"shown_fields": public_link.shown_fields},
        )
        return Response(PublicLinkSerializer(public_link).data, status=status.HTTP_201_CREATED)


class PublicLinkRevokeView(APIView):
    def post(self, request, item_id, link_id):
        item = get_visible_item(request, item_id)
        require_edit_permission(request, item)
        public_link = get_object_or_404(PublicLink, pk=link_id, item=item)
        public_link.revoked_at = timezone.now()
        public_link.save(update_fields=["revoked_at"])
        record_event(
            lab=item.lab,
            actor=request.user,
            kind="access.public_link_revoked",
            item=item,
            summary="Revoked a public link",
        )
        return Response(PublicLinkSerializer(public_link).data)


class PublicItemView(APIView):
    """What anyone with a public link sees: only the fields chosen for that link."""

    permission_classes = [AllowAny]
    throttle_classes = [PublicLinkThrottle]

    def get(self, request, token):
        public_link = (
            PublicLink.objects.select_related("item", "item__item_type", "item__lot")
            .filter(token=token)
            .first()
        )
        if public_link is None or not public_link.is_active or public_link.item.deleted_at:
            raise LabFetchError("This link doesn't work any more.", code="link_inactive", status_code=404)

        item = public_link.item
        all_values = {
            "name": item.name,
            "item_type": item.item_type.name if item.item_type_id else None,
            "concentration": item.concentration,
            "expiry_date": item.expiry_date.isoformat() if item.expiry_date else None,
            "lot": item.lot.lot_number if item.lot_id else None,
            "notes": item.notes,
        }
        return Response({field_name: all_values[field_name] for field_name in public_link.shown_fields})
