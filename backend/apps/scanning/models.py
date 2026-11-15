import secrets
from datetime import timedelta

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


class LiveScanList(LabScopedModel):
    """A list on the computer screen that fills up as someone scans with their phone.

    Both screens belong to the same person: they start the list on the
    computer and scan with their phone, signed in to the same account.
    A list stops taking scans when it's ended, or after LIVE_LIST_HOURS.
    Giving it a name saves it: saved lists stay in "Saved lists" to look at
    again later; unnamed ones are only kept while they're open.
    """

    LIVE_LIST_HOURS = 12

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    name = models.CharField(max_length=120, blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-started_at"]

    @property
    def is_open(self):
        too_old = self.started_at < timezone.now() - timedelta(hours=self.LIVE_LIST_HOURS)
        return self.ended_at is None and not too_old


class LiveScan(models.Model):
    """One code scanned into a live list, and what it turned out to be at the time."""

    scan_list = models.ForeignKey(LiveScanList, on_delete=models.CASCADE, related_name="scans")
    scanned_text = models.CharField(max_length=300)
    kind = models.CharField(max_length=20)  # item, storage_node, no_access or unknown
    item = models.ForeignKey("items.Item", on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    storage_node = models.ForeignKey(
        "storage.StorageNode", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    owning_group_name = models.CharField(max_length=150, blank=True)
    scanned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["pk"]
