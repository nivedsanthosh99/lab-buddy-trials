from django.conf import settings
from django.db import models

from apps.core.models import LabScopedModel


class AppendOnlyQuerySet(models.QuerySet):
    def update(self, **changes):
        raise PermissionError("History events can't be changed.")

    def delete(self):
        raise PermissionError("History events can't be deleted.")


class Event(LabScopedModel):
    """Something that happened: an item moved, a role changed, someone signed in.

    This one table is both the item history and the audit log. Rows are
    only ever added; the model refuses updates and deletes.
    """

    kind = models.CharField(max_length=60, db_index=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, related_name="+")
    item = models.ForeignKey(
        "items.Item", on_delete=models.PROTECT, null=True, blank=True, related_name="events"
    )
    storage_node = models.ForeignKey(
        "storage.StorageNode", on_delete=models.PROTECT, null=True, blank=True, related_name="events"
    )
    summary = models.CharField(max_length=300)
    reason = models.CharField(max_length=500, blank=True)
    # What's needed to show or undo the event, e.g. the previous slot.
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    objects = AppendOnlyQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at", "-id"]

    def save(self, *args, **kwargs):
        if self.pk is not None:
            raise PermissionError("History events can't be changed.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionError("History events can't be deleted.")
