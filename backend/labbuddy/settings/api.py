"""Django REST Framework, request throttling and the cache it uses."""

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["apps.core.authentication.CsrfCheckedSessionAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["apps.accounts.api_permissions.IsSignedInWithTwoFactor"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
        "rest_framework.parsers.MultiPartParser",
    ],
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.StandardPagination",
    "PAGE_SIZE": 50,
    "DEFAULT_THROTTLE_RATES": {
        "login_attempts_per_ip": "20/minute",
        "two_factor_attempts": "10/minute",
        "public_link_views": "60/minute",
        "signed_in_user": "1200/minute",
    },
    "DEFAULT_THROTTLE_CLASSES": ["apps.core.throttles.SignedInUserThrottle"],
    "EXCEPTION_HANDLER": "apps.core.errors.api_exception_handler",
}

# A database-backed cache works the same for every Gunicorn worker, without
# adding Redis. It holds throttle counters and login-failure counters.
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.db.DatabaseCache",
        "LOCATION": "labbuddy_cache",
    }
}
