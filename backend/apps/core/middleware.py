"""Security headers that Django doesn't set on its own."""

CONTENT_SECURITY_POLICY = "; ".join(
    [
        "default-src 'self'",
        # WebAssembly (the camera's code reader) may run; JavaScript eval still may not.
        "script-src 'self' 'wasm-unsafe-eval'",
        # Inline styles are allowed because the dialog library adds a small
        # <style> tag to lock page scrolling. Scripts stay strictly 'self'.
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "connect-src 'self'",
        "media-src 'self' blob:",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ]
)

# The camera is used for QR scanning. Everything else is switched off.
PERMISSIONS_POLICY = "camera=(self), microphone=(), geolocation=(), payment=(), usb=()"


class SecurityHeadersMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response.setdefault("Content-Security-Policy", CONTENT_SECURITY_POLICY)
        response.setdefault("Permissions-Policy", PERMISSIONS_POLICY)
        response.setdefault("Cross-Origin-Resource-Policy", "same-origin")
        # Also set by Django's clickjacking middleware; here too so early answers (like /health) carry it.
        response.setdefault("X-Frame-Options", "DENY")
        if request.path.startswith("/api/"):
            # API answers can contain private lab data; never cache them.
            response.setdefault("Cache-Control", "no-store")
        return response


class HealthCheckMiddleware:
    """Answers /health before anything that checks the Host header.

    Hosting platforms check health from inside their network, with an
    internal address as the Host and plain HTTP. With the allowed hosts
    locked to the real address and HTTPS enforced, those checks would get
    400 or a redirect. /health only says whether the app and database are up.
    """

    HEALTH_PATHS = {"/health", "/health/"}

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path in self.HEALTH_PATHS and request.method in {"GET", "HEAD"}:
            from apps.core.views import health

            return health(request)
        return self.get_response(request)
