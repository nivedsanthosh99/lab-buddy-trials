from django.urls import path

from apps.transfer import sheet_views, views

urlpatterns = [
    path("imports/", views.ImportListView.as_view(), name="import-list"),
    path("imports/<int:job_id>/<str:step>/", views.ImportStepView.as_view(), name="import-step"),
    path("items/sheet/<str:step>/", sheet_views.SheetView.as_view(), name="item-sheet"),
    path("export/items.csv", views.ExportItemsView.as_view(), name="export-items"),
    path("backup/", views.BackupView.as_view(), name="backup"),
]
