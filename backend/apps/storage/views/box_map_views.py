from django.http import HttpResponse
from rest_framework.views import APIView

from apps.access.policies import get_visible_storage_node, visible_items
from apps.items.models import Item
from apps.storage.box_map_pdf import draw_box_map


class BoxMapPdfView(APIView):
    """A printable map of a box, to tape on the freezer door."""

    def get(self, request, node_id):
        node = get_visible_storage_node(request, node_id)
        items = visible_items(request).filter(storage_node=node, status__in=Item.STATUSES_IN_STORAGE)
        all_taken_slots = set(
            Item.objects.filter(
                storage_node=node, deleted_at__isnull=True, status__in=Item.STATUSES_IN_STORAGE
            ).values_list("slot_row", "slot_column")
        )
        pdf_bytes = draw_box_map(node, list(items), all_taken_slots)
        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        response["Content-Disposition"] = f'inline; filename="box-map-{node.short_id}.pdf"'
        return response
