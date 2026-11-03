from django.conf import settings
from django.db import models

from apps.core.models import LabScopedModel


class ImportJob(LabScopedModel):
    """One spreadsheet import: uploaded, previewed, saved, and maybe undone."""

    STATUS_PREVIEWING = "previewing"
    STATUS_SAVED = "saved"
    STATUS_UNDONE = "undone"

    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+")
    file_name = models.CharField(max_length=255)
    status = models.CharField(max_length=20, default=STATUS_PREVIEWING)
    headers = models.JSONField(default=list)
    rows = models.JSONField(default=list)
    column_mapping = models.JSONField(default=dict, blank=True)
    target_storage_node = models.ForeignKey(
        "storage.StorageNode", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    created_item_ids = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    saved_at = models.DateTimeField(null=True, blank=True)
    undone_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
