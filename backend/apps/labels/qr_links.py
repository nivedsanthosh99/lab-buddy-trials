from django.conf import settings


def site_address(request):
    """The address printed in QR codes. APP_URL wins if it's set."""
    if settings.APP_URL:
        return settings.APP_URL.rstrip("/")
    return request.build_absolute_uri("/").rstrip("/")


def qr_link(request, short_id):
    # The QR code holds only a random ID. Opening it still requires access.
    return f"{site_address(request)}/q/{short_id}"
