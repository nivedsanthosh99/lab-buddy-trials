"""The in-app sheet: many items typed or pasted at once.

POST /api/items/sheet/check/ checks every row and saves nothing.
POST /api/items/sheet/save/  saves the rows only if every row is fine, so a
fixed sheet can be sent again without making duplicates.

A row may name a pending scan. Its barcode and place are then the defaults,
and the scan is marked done once the item exists.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.history.recording import record_event
from apps.scanning.views import pending_scans_for
from apps.transfer.importing.column_matching import IMPORT_TARGETS
from apps.transfer.importing.saving_rows import RowSaver, SheetRow

MAXIMUM_SHEET_ROWS = 500


class SheetRowSerializer(serializers.Serializer):
    values = serializers.DictField(child=serializers.CharField(max_length=10000, allow_blank=True))
    pending_scan = serializers.IntegerField(required=False, allow_null=True)

    def validate_values(self, values):
        return {target: text for target, text in values.items() if target in IMPORT_TARGETS}


class SheetSerializer(serializers.Serializer):
    rows = serializers.ListField(child=SheetRowSerializer(), min_length=1, max_length=MAXIMUM_SHEET_ROWS)


class SheetView(APIView):
    def post(self, request, step):
        if step not in {"check", "save"}:
            raise NotFound()
        form = SheetSerializer(data=request.data)
        form.is_valid(raise_exception=True)

        scans_by_id = pending_scans_by_id(request, form.validated_data["rows"])
        rows = [
            sheet_row(row_number, submitted, scans_by_id.get(submitted.get("pending_scan")))
            for row_number, submitted in enumerate(form.validated_data["rows"], start=1)
        ]
        saver = RowSaver(request, event_summary="Added from a sheet")

        with transaction.atomic():
            results = saver.save_rows(rows)
            every_row_is_fine = all(result.is_ok for result in results)
            if step == "check" or not every_row_is_fine:
                transaction.set_rollback(True)
            else:
                mark_scans_done(rows, results, scans_by_id)
                record_event(
                    lab=request.user.lab,
                    actor=request.user,
                    kind="data.imported",
                    summary=f"Added {len(results)} items from a sheet",
                )

        saved = step == "save" and every_row_is_fine
        return Response(
            {
                "saved": saved,
                "item_ids": [result.item_id for result in results] if saved else [],
                "rows": [
                    {"row_number": result.row_number, "place": result.place, "problems": result.problems}
                    for result in results
                ],
            },
            status=status.HTTP_201_CREATED if saved else status.HTTP_200_OK,
        )


def pending_scans_by_id(request, submitted_rows):
    scan_ids = {row["pending_scan"] for row in submitted_rows if row.get("pending_scan")}
    if not scan_ids:
        return {}
    scans = pending_scans_for(request).filter(pk__in=scan_ids).select_related("storage_node")
    return {scan.pk: scan for scan in scans}


def sheet_row(row_number, submitted, scan):
    values = dict(submitted["values"])
    default_place = None
    if scan is not None:
        if not values.get("external_barcode", "").strip():
            values["external_barcode"] = scan.scanned_text
        if scan.storage_node is not None and not scan.storage_node.archived_at:
            scan_slot = (scan.slot_row, scan.slot_column) if scan.slot_row and scan.slot_column else None
            default_place = (scan.storage_node, scan_slot)
    return SheetRow(
        row_number=row_number,
        values=values,
        default_place=default_place,
        pending_scan_id=scan.pk if scan else None,
    )


def mark_scans_done(rows, results, scans_by_id):
    now = timezone.now()
    for row, result in zip(rows, results, strict=True):
        scan = scans_by_id.get(row.pending_scan_id)
        if scan is not None and result.item_id:
            scan.resolved_item_id = result.item_id
            scan.resolved_at = now
            scan.save(update_fields=["resolved_item", "resolved_at"])
