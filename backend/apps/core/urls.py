from django.urls import path

from apps.core import views

urlpatterns = [
    path("setup/", views.FirstRunSetupView.as_view(), name="first-run-setup"),
    path("lab/", views.LabSettingsView.as_view(), name="lab-settings"),
]
