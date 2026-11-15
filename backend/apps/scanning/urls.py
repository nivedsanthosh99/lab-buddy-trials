from django.urls import path

from apps.scanning import live_views, views

urlpatterns = [
    path("scan/resolve/", views.ResolveScanView.as_view(), name="scan-resolve"),
    path("pending-scans/", views.PendingScanListView.as_view(), name="pending-scan-list"),
    path("live-scans/", live_views.LiveScanListsView.as_view(), name="live-scan-lists"),
    path("live-scans/saved/", live_views.SavedListsView.as_view(), name="live-scan-saved"),
    path("live-scans/phone-link.svg", live_views.PhoneLinkQrView.as_view(), name="live-scan-phone-link"),
    path("live-scans/<int:list_id>/", live_views.LiveScanListView.as_view(), name="live-scan-list"),
    path("live-scans/<int:list_id>/scans/", live_views.LiveScanAddView.as_view(), name="live-scan-add"),
    path(
        "live-scans/<int:list_id>/scans/<int:scan_id>/remove/",
        live_views.LiveScanRemoveView.as_view(),
        name="live-scan-remove",
    ),
    path("live-scans/<int:list_id>/end/", live_views.LiveScanEndView.as_view(), name="live-scan-end"),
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
