"""Live scan lists: scan with your phone, watch the list grow on your computer.

The computer starts a list and asks for new scans every second or so
(GET …/?after=<last scan id>); the phone sends each code it reads. Both are
the same person, signed in on both devices, and only they can see the list.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import NotFound
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import visible_items, visible_storage_nodes
from apps.core.errors import LabFetchError
from apps.core.qr_codes import make_qr_code_svg
from apps.labels.pdf.label_content import describe_item_location
from apps.labels.qr_links import site_address
from apps.labels.qr_views import svg_response
from apps.scanning.models import LiveScan, LiveScanList
from apps.scanning.resolving import resolve_scan

MAXIMUM_SCANS_PER_LIST = 2000
SCANS_PER_REPLY = 500


def my_lists(request):
    return LiveScanList.objects.filter(lab=request.user.lab, owner=request.user)


def open_list_or_404(request, list_id):
    scan_list = get_object_or_404(my_lists(request), pk=list_id)
    if not scan_list.is_open:
        raise LabFetchError("This live list has ended. Start a new one on the computer.", code="live_list_ended")
    return scan_list


def describe_list(scan_list):
    return {
        "id": scan_list.pk,
        "name": scan_list.name,
        "started_at": scan_list.started_at,
        "is_open": scan_list.is_open,
        "scan_count": scan_list.scans.count(),
    }


def describe_scans(request, scans):
    """What each scan is now, as this person may see it (a tube moved since shows its new place)."""
    items_by_id = {
        item.pk: item
        for item in visible_items(request)
        .filter(pk__in=[scan.item_id for scan in scans if scan.item_id])
        .select_related("storage_node", "item_type")
    }
    nodes_by_id = {
        node.pk: node
        for node in visible_storage_nodes(request).filter(
            pk__in=[scan.storage_node_id for scan in scans if scan.storage_node_id]
        )
    }
    described = []
    for scan in scans:
        entry = {"id": scan.pk, "scanned_text": scan.scanned_text, "scanned_at": scan.scanned_at, "kind": scan.kind}
        item = items_by_id.get(scan.item_id)
        node = nodes_by_id.get(scan.storage_node_id)
        if scan.kind == "item" and item:
            entry["item"] = {
                "id": item.pk,
                "name": item.name,
                "short_id": item.short_id,
                "status": item.status,
                "type_name": item.item_type.name if item.item_type else "",
                "place": describe_item_location(item),
            }
        elif scan.kind == "storage_node" and node:
            entry["storage_node"] = {"id": node.pk, "name": node.name, "short_id": node.short_id}
        elif scan.kind in {"item", "storage_node"}:
            entry["kind"] = "no_access"  # Hidden or deleted since it was scanned.
        if scan.owning_group_name:
            entry["owning_group_name"] = scan.owning_group_name
        described.append(entry)
    return described


class LiveScanListsView(APIView):
    def get(self, request):
        """The person's open list, if any: the phone uses this to find where to send scans."""
        scan_list = next((candidate for candidate in my_lists(request)[:5] if candidate.is_open), None)
        return Response({"list": describe_list(scan_list) if scan_list else None})

    @transaction.atomic
    def post(self, request):
        """Starts a new list, ending any other open one: scans go to one place only.

        Unsaved lists that have ended are cleared out here, so only saved
        lists (and the open one) are kept.
        """
        my_lists(request).filter(ended_at__isnull=True).update(ended_at=timezone.now())
        my_lists(request).filter(name="").delete()
        scan_list = LiveScanList.objects.create(lab=request.user.lab, owner=request.user)
        return Response({"list": describe_list(scan_list)}, status=status.HTTP_201_CREATED)


class SaveListSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120, allow_blank=True, trim_whitespace=True)


class SavedListsView(APIView):
    """GET: the person's saved (named) lists, newest first."""

    def get(self, request):
        saved = my_lists(request).exclude(name="")[:100]
        return Response({"lists": [describe_list(scan_list) for scan_list in saved]})


class LiveScanListView(APIView):
    def patch(self, request, list_id):
        """Saves the list under a name (or, with an empty name, stops keeping it)."""
        scan_list = get_object_or_404(my_lists(request), pk=list_id)
        form = SaveListSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        scan_list.name = form.validated_data["name"]
        scan_list.save(update_fields=["name"])
        return Response({"list": describe_list(scan_list)})

    def delete(self, request, list_id):
        get_object_or_404(my_lists(request), pk=list_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    def get(self, request, list_id):
        scan_list = get_object_or_404(my_lists(request), pk=list_id)
        try:
            after = int(request.query_params.get("after", "0"))
        except ValueError:
            after = 0
        new_scans = list(scan_list.scans.filter(pk__gt=after)[:SCANS_PER_REPLY])
        return Response({"list": describe_list(scan_list), "scans": describe_scans(request, new_scans)})


class AddScanSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=300, trim_whitespace=True)


class LiveScanAddView(APIView):
    def post(self, request, list_id):
        scan_list = open_list_or_404(request, list_id)
        if scan_list.scans.count() >= MAXIMUM_SCANS_PER_LIST:
            raise LabFetchError("This list is full. Start a new one on the computer.", code="live_list_full")
        form = AddScanSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        code = form.validated_data["code"]
        result = resolve_scan(request, code)
        scan = LiveScan.objects.create(
            scan_list=scan_list,
            scanned_text=code,
            kind=result.kind,
            item_id=result.record_id if result.kind == "item" else None,
            storage_node_id=result.record_id if result.kind == "storage_node" else None,
            owning_group_name=result.owning_group_name or "",
        )
        return Response({"scan": describe_scans(request, [scan])[0]}, status=status.HTTP_201_CREATED)


class LiveScanRemoveView(APIView):
    def post(self, request, list_id, scan_id):
        scan_list = get_object_or_404(my_lists(request), pk=list_id)
        deleted, _ = scan_list.scans.filter(pk=scan_id).delete()
        if not deleted:
            raise NotFound()
        return Response(status=status.HTTP_204_NO_CONTENT)


class LiveScanEndView(APIView):
    def post(self, request, list_id):
        scan_list = get_object_or_404(my_lists(request), pk=list_id)
        if scan_list.ended_at is None:
            scan_list.ended_at = timezone.now()
            scan_list.save(update_fields=["ended_at"])
        return Response({"list": describe_list(scan_list)})


class PhoneLinkQrView(APIView):
    """A QR code of this LabFetch's scan page, shown on the computer for the phone to open."""

    def get(self, request):
        return svg_response(make_qr_code_svg(f"{site_address(request)}/scan"))
