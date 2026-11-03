from django.urls import path

from apps.labels import views

urlpatterns = [
    path("labels/templates/", views.LabelTemplateListView.as_view(), name="label-template-list"),
    path(
        "labels/templates/<int:template_id>/",
        views.LabelTemplateDetailView.as_view(),
        name="label-template-detail",
    ),
    path("labels/print/", views.PrintLabelsView.as_view(), name="label-print"),
]
