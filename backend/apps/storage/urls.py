from django.urls import path

from apps.storage.views import box_map_views, change_views, layout_views, tree_views

urlpatterns = [
    path("storage/tree/", tree_views.StorageTreeView.as_view(), name="storage-tree"),
    path("storage/templates/", change_views.StarterTemplateView.as_view(), name="storage-templates"),
    path("storage/nodes/", change_views.StorageNodeCreateView.as_view(), name="storage-node-create"),
    path(
        "storage/nodes/<int:node_id>/",
        change_views.StorageNodeDetailView.as_view(),
        name="storage-node-detail",
    ),
    path(
        "storage/nodes/<int:node_id>/contents/",
        tree_views.StorageNodeContentsView.as_view(),
        name="storage-node-contents",
    ),
    path(
        "storage/nodes/<int:node_id>/box-map.pdf",
        box_map_views.BoxMapPdfView.as_view(),
        name="storage-box-map",
    ),
    # The layout builder. These come before the catch-all "<action>/" below.
    path("storage/nodes/<int:node_id>/arrange/", layout_views.ArrangeView.as_view(), name="storage-arrange"),
    path("storage/nodes/<int:node_id>/rearrange/", layout_views.RearrangeView.as_view(), name="storage-rearrange"),
    path("storage/nodes/<int:node_id>/copy-beside/", layout_views.CopyBesideView.as_view(), name="storage-copy-beside"),
    path(
        "storage/nodes/<int:node_id>/<slug:action>/",
        change_views.StorageNodeActionView.as_view(),
        name="storage-node-action",
    ),
]
