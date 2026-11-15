from django.db.models import Count

from apps.items.models import Item


def count_items_in_storage(node_ids):
    """How many items sit directly in each node (not counting sub-nodes)."""
    counts = (
        Item.objects.filter(
            storage_node_id__in=node_ids, deleted_at__isnull=True, status__in=Item.STATUSES_IN_STORAGE
        )
        .values("storage_node_id")
        .annotate(total=Count("id"))
    )
    return {row["storage_node_id"]: row["total"] for row in counts}
