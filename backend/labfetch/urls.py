from django.urls import include, path, re_path

from apps.core.views import health, single_page_app

api_patterns = [
    path("auth/", include("apps.accounts.urls")),
    path("", include("apps.core.urls")),
    path("", include("apps.access.urls")),
    path("", include("apps.storage.urls")),
    # Scanning comes before items: items has a catch-all "items/<id>/<action>/".
    path("", include("apps.scanning.urls")),
    path("", include("apps.items.urls")),
    path("", include("apps.history.urls")),
    path("", include("apps.labels.urls")),
    path("", include("apps.transfer.urls")),
    path("", include("apps.dashboard.urls")),
]

urlpatterns = [
    path("health", health, name="health"),
    path("health/", health),
    path("api/", include(api_patterns)),
    # Everything else is a page of the React app (it does its own routing).
    re_path(r"^(?!api/|static/|assets/).*$", single_page_app, name="single-page-app"),
]
