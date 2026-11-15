"""Helpers for the visual label designer: stock sizes, code pictures and sample data."""

import math

from django.http import HttpResponse
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import visible_items
from apps.items.models import Item
from apps.labels.codes import MAXIMUM_CODE_TEXT, code_module_count, code_svg, snapped_square_mm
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
    """GET /api/labels/code.svg?kind=qr&value=…&side_mm=8 — the picture the designer shows.

    side_mm is the printed size, so the designer shows the same code the PDF prints.
    """

    def get(self, request):
        kind, value, side_mm = read_code_query(request)
        response = HttpResponse(code_svg(kind, value, side_mm), content_type="image/svg+xml")
        response["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'"
        response["Cache-Control"] = "private, max-age=300"
        return response


def read_code_query(request):
    kind = request.query_params.get("kind", "qr")
    if kind not in {"qr", "datamatrix", "barcode"}:
        kind = "qr"
    value = (request.query_params.get("value") or "LABFETCH")[:MAXIMUM_CODE_TEXT]
    try:
        side_mm = float(request.query_params.get("side_mm", ""))
    except ValueError:
        side_mm = None
    # "nan" and "inf" parse as numbers but aren't sizes.
    side_mm = min(max(side_mm, 1), 500) if side_mm is not None and math.isfinite(side_mm) else None
    return kind, value, side_mm


class CodeSizeView(APIView):
    """GET /api/labels/code-size/?kind=qr&value=…&side_mm=8&dpi=300 — squares and printer dots, for the size advice."""

    def get(self, request):
        kind, value, side_mm = read_code_query(request)
        printer_dpi = request.query_params.get("dpi", "300")
        printer_dpi = int(printer_dpi) if printer_dpi in {"203", "300", "600"} else 300
        modules = code_module_count(kind, value, side_mm)
        if not modules or not side_mm:
            return Response({"modules": modules, "module_mm": None, "dots_per_module": None})
        square_mm, dots = snapped_square_mm(side_mm, modules, printer_dpi)
        return Response(
            {
                "modules": modules,
                "module_mm": round(square_mm, 3),
                "dots_per_module": dots,
                "printed_side_mm": round(square_mm * modules, 2),
            }
        )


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
