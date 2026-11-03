from django.urls import path

from apps.history import views

urlpatterns = [path("audit-log/", views.AuditLogView.as_view(), name="audit-log")]
