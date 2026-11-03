import secrets

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.core.models import LabScopedModel


class PendingScan(LabScopedModel):
    """A barcode scanned at the freezer that nobody has described yet.

    People scan now and fill in the details later at their desk.
    """

    scanned_text = models.CharField(max_length=200)
    scanned_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+")
    storage_node = models.ForeignKey(
        "storage.StorageNode", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    slot_row = models.PositiveSmallIntegerField(null=True, blank=True)
    slot_column = models.PositiveSmallIntegerField(null=True, blank=True)
    note = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_item = models.ForeignKey(
        "items.Item", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]


def new_public_token():
    return secrets.token_urlsafe(24)


class PublicLink(LabScopedModel):
    """An opt-in, read-only link that works without signing in.

    Off by default. Shows only the chosen fields, can expire, and can be
    revoked; the old link then stops working.
    """

    SHAREABLE_FIELDS = ["name", "item_type", "concentration", "expiry_date", "lot", "notes"]

    item = models.ForeignKey("items.Item", on_delete=models.CASCADE, related_name="public_links")
    token = models.CharField(max_length=64, unique=True, default=new_public_token, editable=False)
    shown_fields = models.JSONField(default=list)
    expires_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_active(self):
        if self.revoked_at:
            return False
        return self.expires_at is None or self.expires_at > timezone.now()
