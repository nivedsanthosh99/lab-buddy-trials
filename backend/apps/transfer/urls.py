from django.urls import path

from apps.transfer import views

urlpatterns = [
    path("imports/", views.ImportListView.as_view(), name="import-list"),
    path("imports/<int:job_id>/<str:step>/", views.ImportStepView.as_view(), name="import-step"),
    path("export/items.csv", views.ExportItemsView.as_view(), name="export-items"),
    path("backup/", views.BackupView.as_view(), name="backup"),
]
