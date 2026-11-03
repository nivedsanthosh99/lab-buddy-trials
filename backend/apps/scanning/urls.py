from django.urls import path

from apps.scanning import views

urlpatterns = [
    path("scan/resolve/", views.ResolveScanView.as_view(), name="scan-resolve"),
    path("pending-scans/", views.PendingScanListView.as_view(), name="pending-scan-list"),
    path(
        "pending-scans/<int:scan_id>/resolve/",
        views.PendingScanResolveView.as_view(),
        name="pending-scan-resolve",
    ),
    path("items/<int:item_id>/public-links/", views.PublicLinkListView.as_view(), name="public-link-list"),
    path(
        "items/<int:item_id>/public-links/<int:link_id>/revoke/",
        views.PublicLinkRevokeView.as_view(),
        name="public-link-revoke",
    ),
    path("public/<str:token>/", views.PublicItemView.as_view(), name="public-item"),
]
