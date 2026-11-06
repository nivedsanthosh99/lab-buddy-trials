from urllib.parse import urlsplit

from django.conf import settings


def site_address(request):
    """The address printed in QR codes. APP_URL wins if it's set."""
    if settings.APP_URL:
        return settings.APP_URL.rstrip("/")
    return request.build_absolute_uri("/").rstrip("/")


def qr_link(request, short_id):
    """The link in a QR code. It holds only a random ID; opening it still requires access.

    It is written in capitals (HTTPS://LAB.EXAMPLE.ORG/Q/K7QM2XRP) where that
    is safe: QR codes store capitals, digits and a few symbols in a compact
    mode, so the code has fewer, bigger squares and prints better on small
    labels. Web addresses ignore the case of the scheme and host, and the app
    accepts /Q/ as well as /q/. A path after the host keeps its own case.
    """
    address = site_address(request)
    parts = urlsplit(address)
    if parts.path in ("", "/"):
        return f"{address.upper()}/Q/{short_id.upper()}"
    return f"{address}/q/{short_id}"
