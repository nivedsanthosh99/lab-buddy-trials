"""Helpers for the visual label designer: stock sizes, code pictures and sample data."""

from django.http import HttpResponse
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import visible_items
from apps.items.models import Item
from apps.labels.codes import MAXIMUM_CODE_TEXT, code_svg
from apps.labels.elements import CODE_VALUES, LABEL_FIELDS
from apps.labels.pdf.label_content import item_label
from apps.labels.qr_links import qr_link
from apps.labels.stock_library import STOCK_LIBRARY

SAMPLE_ROW_COUNT = 12
MAXIMUM_PREVIEWED = 60


class LabelStockView(APIView):
    """The preset stock library plus the fields and code values a label can use."""

    def get(self, request):
        return Response({"stocks": STOCK_LIBRARY, "fields": LABEL_FIELDS, "code_values": CODE_VALUES})


class CodePictureView(APIView):
    """GET /api/labels/code.svg?kind=qr&value=… — the picture the designer shows for a code element."""

    def get(self, request):
        kind = request.query_params.get("kind", "qr")
        if kind not in {"qr", "datamatrix", "barcode"}:
            kind = "qr"
        value = (request.query_params.get("value") or "LABFETCH")[:MAXIMUM_CODE_TEXT]
        response = HttpResponse(code_svg(kind, value), content_type="image/svg+xml")
        response["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'"
        response["Cache-Control"] = "private, max-age=300"
        return response


class SampleRowsView(APIView):
    """Real items to preview a design with ("Row 3 of 12"), using the same values as printing.

    ?item_ids=1,2,3 previews chosen items (the print page); otherwise the newest ones.
    """

    def get(self, request):
        items = visible_items(request).select_related("storage_node", "item_type", "owner", "lot")
        chosen_ids = [
            int(part)
            for part in request.query_params.get("item_ids", "").split(",")
            if part.strip().isdigit()
        ][:MAXIMUM_PREVIEWED]
        if chosen_ids:
            items_by_id = {item.pk: item for item in items.filter(pk__in=chosen_ids)}
            items = [items_by_id[item_id] for item_id in chosen_ids if item_id in items_by_id]
        elif request.query_params.get("box", "").isdigit():
            items = items.filter(
                storage_node_id=int(request.query_params["box"]), status__in=Item.STATUSES_IN_STORAGE
            ).order_by("slot_row", "slot_column")[:MAXIMUM_PREVIEWED]
        else:
            items = items.filter(status__in=Item.STATUSES_IN_STORAGE).order_by("-created_at")[
                :SAMPLE_ROW_COUNT
            ]
        rows = []
        for item in items:
            content = item_label(item, qr_link(request, item.short_id))
            rows.append({"item_id": item.pk, "values": content.values, "code_values": content.code_values})
        return Response(rows)
