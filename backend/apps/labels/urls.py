from django.urls import path

from apps.labels import qr_views, views

urlpatterns = [
    path("labels/templates/", views.LabelTemplateListView.as_view(), name="label-template-list"),
    path(
        "labels/templates/<int:template_id>/",
        views.LabelTemplateDetailView.as_view(),
        name="label-template-detail",
    ),
    path("labels/print/", views.PrintLabelsView.as_view(), name="label-print"),
    path("qr/items/<int:item_id>.svg", qr_views.ItemQrCodeView.as_view(), name="item-qr"),
    path("qr/storage/<int:node_id>.svg", qr_views.StorageQrCodeView.as_view(), name="storage-qr"),
]
