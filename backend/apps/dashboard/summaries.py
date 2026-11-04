"""The numbers and lists on the home page. Every count is worked out here,
from what the signed-in person may see; nothing is typed into the page."""

from datetime import timedelta

from django.db.models import Count, F, Q
from django.utils import timezone

from apps.history.models import Event
from apps.history.serializers import EventSerializer
from apps.items.models import Item
from apps.storage.models import UNIT_KINDS, StorageKind

RECENT_ACTIVITY_LENGTH = 8
STILL_IN_STORAGE = Q(items__deleted_at__isnull=True, items__status__in=Item.STATUSES_IN_STORAGE)


def stat_cards(items_in_storage, boxes, pending_scan_count, expiry_warning_days):
    today = timezone.localdate()
    week_ago = timezone.now() - timedelta(days=7)
    low_on_stock = items_in_storage.filter(
        quantity__isnull=False, low_stock_threshold__isnull=False, quantity__lte=F("low_stock_threshold")
    ).count()
    expiring = items_in_storage.filter(
        expiry_date__isnull=False, expiry_date__lte=today + timedelta(days=expiry_warning_days)
    ).count()
    capacity = sum(box.capacity or 0 for box in boxes)
    used = sum(box.filled for box in boxes)
    return {
        "records": items_in_storage.count(),
        "added_this_week": items_in_storage.filter(created_at__gte=week_ago).count(),
        "flagged": low_on_stock + expiring,
        "low_on_stock": low_on_stock,
        "expiring": expiring,
        # Free positions only count boxes with a known size (never invent precision).
        "free_positions": capacity - used if capacity else None,
        "free_share": round(100 * (capacity - used) / capacity) if capacity else None,
        "pending_scans": pending_scan_count,
    }


def boxes_with_fill(visible_nodes):
    return list(
        visible_nodes.filter(kind=StorageKind.BOX, rows__isnull=False, columns__isnull=False).annotate(
            filled=Count("items", filter=STILL_IN_STORAGE, distinct=True)
        )
    )


def storage_units(visible_nodes, boxes):
    """One tile per freezer, fridge or dewar: how full its boxes are."""
    units = visible_nodes.filter(kind__in=UNIT_KINDS).order_by("sort_order", "name")
    tiles = []
    for unit in units:
        boxes_inside = [box for box in boxes if box.path.startswith(unit.path)]
        capacity = sum(box.capacity for box in boxes_inside)
        items_inside = visible_nodes.filter(path__startswith=unit.path).aggregate(
            total=Count("items", filter=STILL_IN_STORAGE, distinct=True)
        )["total"]
        tiles.append(
            {
                "id": unit.pk,
                "name": unit.name,
                "short_id": unit.short_id,
                "kind": unit.kind,
                "temperature_label": unit.temperature_label,
                "item_count": items_inside,
                "box_count": len(boxes_inside),
                "capacity": capacity or None,
                "used": sum(box.filled for box in boxes_inside) if capacity else None,
            }
        )
    return tiles


def recent_activity(request, visible_item_ids):
    """The newest events on items this person can see. Nothing about hidden items."""
    events = (
        Event.objects.filter(lab=request.user.lab, item_id__in=visible_item_ids, kind__startswith="item.")
        .select_related("actor", "item")
        .order_by("-created_at", "-id")[:RECENT_ACTIVITY_LENGTH]
    )
    activity = []
    for event in events:
        described = EventSerializer(event).data
        described["item_name"] = event.item.name
        described["item_short_id"] = event.item.short_id
        activity.append(described)
    return activity
