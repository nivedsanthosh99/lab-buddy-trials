from django.urls import path

from apps.labels import qr_views
from apps.labels.views import designer_views, print_views, queue_views, template_views

urlpatterns = [
    path("labels/templates/", template_views.LabelTemplateListView.as_view(), name="label-template-list"),
    path(
        "labels/templates/<int:template_id>/",
        template_views.LabelTemplateDetailView.as_view(),
        name="label-template-detail",
    ),
    path(
        "labels/templates/<int:template_id>/duplicate/",
        template_views.LabelTemplateDuplicateView.as_view(),
        name="label-template-duplicate",
    ),
    path("labels/stocks/", designer_views.LabelStockView.as_view(), name="label-stocks"),
    path("labels/code.svg", designer_views.CodePictureView.as_view(), name="label-code-picture"),
    path("labels/code-size/", designer_views.CodeSizeView.as_view(), name="label-code-size"),
    path("labels/sample-rows/", designer_views.SampleRowsView.as_view(), name="label-sample-rows"),
    path("labels/print/", print_views.PrintLabelsView.as_view(), name="label-print"),
    path("labels/queue/", queue_views.LabelQueueView.as_view(), name="label-queue"),
    path("labels/queue/remove/", queue_views.LabelQueueRemoveView.as_view(), name="label-queue-remove"),
    path("labels/queue/clear/", queue_views.LabelQueueClearView.as_view(), name="label-queue-clear"),
    path("qr/items/<int:item_id>.svg", qr_views.ItemQrCodeView.as_view(), name="item-qr"),
    path("qr/storage/<int:node_id>.svg", qr_views.StorageQrCodeView.as_view(), name="storage-qr"),
]
