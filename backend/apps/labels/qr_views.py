from django.http import HttpResponse
from rest_framework.views import APIView

from apps.access.policies import get_visible_item, get_visible_storage_node
from apps.core.qr_codes import make_qr_code_svg
from apps.labels.qr_links import qr_link


def svg_response(svg_text):
    response = HttpResponse(svg_text, content_type="image/svg+xml")
    # Only our own QR markup; the page can't run anything inside it.
    response["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'"
    return response


class ItemQrCodeView(APIView):
    """The item's QR code, as on its label, for the item page header."""

    def get(self, request, item_id):
        item = get_visible_item(request, item_id, include_trashed=True)
        return svg_response(make_qr_code_svg(qr_link(request, item.short_id)))


class StorageQrCodeView(APIView):
    def get(self, request, node_id):
        node = get_visible_storage_node(request, node_id)
        return svg_response(make_qr_code_svg(qr_link(request, node.short_id)))
