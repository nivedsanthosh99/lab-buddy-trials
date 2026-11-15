from django.db import transaction
from django.utils import timezone

from apps.core.errors import LabFetchError
from apps.history.recording import record_event
from apps.items.models import Item
from apps.items.services.custody import move_to_trash
from apps.transfer.models import ImportJob


@transaction.atomic
def undo_import(job, actor):
    """Moves every item the import created to the trash (they can be restored)."""
    if job.status != ImportJob.STATUS_SAVED:
        raise LabFetchError("Only a saved import can be undone.", code="cannot_undo_import")

    created_items = Item.objects.filter(lab=job.lab, pk__in=job.created_item_ids, deleted_at__isnull=True)
    for item in created_items:
        move_to_trash(item=item, actor=actor, reason=f"Undid import of {job.file_name}")

    job.status = ImportJob.STATUS_UNDONE
    job.undone_at = timezone.now()
    job.save(update_fields=["status", "undone_at"])
    record_event(
        lab=job.lab, actor=actor, kind="data.import_undone", summary=f"Undid import of {job.file_name}"
    )
