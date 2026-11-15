"""Filters, sorting and facet counts shared by search and CSV export."""

from datetime import timedelta

from django.db.models import Count, F
from django.utils import timezone

from apps.items.models import Item, ItemStatus
from apps.items.services.search import filter_by_search_words

# Column → database ordering. Only these are allowed, so the sort can't be abused.
SORT_COLUMNS = {
    "name": ["name", "id"],
    "short_id": ["short_id"],
    "type": ["item_type__name", "name"],
    "location": ["storage_node__path", "slot_row", "slot_column"],
    "quantity": ["quantity", "name"],
    "expiry": ["expiry_date", "name"],
    "created": ["created_at"],
}


def filter_items(items, parameters, user, skip=()):
    """`skip` leaves out one filter, so a facet can count its own options."""
    status_filter = parameters.get("status", "in_storage_or_taken_out")
    if "status" not in skip:
        if status_filter == "in_storage_or_taken_out":
            items = items.filter(status__in=Item.STATUSES_IN_STORAGE)
        elif status_filter != "any":
            items = items.filter(status=status_filter)

    if "item_type" not in skip and parameters.get("item_type", "").isdigit():
        items = items.filter(item_type_id=int(parameters["item_type"]))
    if parameters.get("owner") == "me":
        items = items.filter(owner=user)
    if parameters.get("inside", "").isdigit():
        items = items.filter(storage_node__path__contains=f"/{int(parameters['inside'])}/")
    if parameters.get("flag"):
        items = filter_by_flag(items, parameters["flag"], user)
    if parameters.get("q"):
        items = filter_by_search_words(items, parameters["q"][:200])
    return items


def filter_by_flag(items, flag, user):
    """The "needs attention" filters the dashboard and alerts link to."""
    if flag == "low_stock":
        return items.filter(
            quantity__isnull=False, low_stock_threshold__isnull=False, quantity__lte=F("low_stock_threshold")
        )
    if flag == "expiring":
        warning_end = timezone.localdate() + timedelta(days=user.lab.expiry_warning_days)
        return items.filter(expiry_date__isnull=False, expiry_date__lte=warning_end)
    return items


def sort_items(items, sort_parameter):
    """`name`, `-name`, `location`… Unknown columns fall back to name."""
    sort_parameter = (sort_parameter or "name").strip()
    is_descending = sort_parameter.startswith("-")
    columns = SORT_COLUMNS.get(sort_parameter.lstrip("-"), SORT_COLUMNS["name"])
    ordering = [f"-{column}" if is_descending else column for column in columns]
    return items.order_by(*ordering, "id")


def facet_counts(visible, parameters, user):
    """Live counts for the facet rail: each facet counted with the other filters applied."""
    by_type = (
        filter_items(visible, parameters, user, skip=("item_type",))
        .values("item_type_id", "item_type__name", "item_type__preset_key")
        .annotate(count=Count("id", distinct=True))
        .order_by("item_type__name")
    )
    by_status = (
        filter_items(visible, parameters, user, skip=("status",))
        .order_by()  # Without this, the default ordering by name would split the groups.
        .values("status")
        .annotate(count=Count("id", distinct=True))
    )
    status_counts = {row["status"]: row["count"] for row in by_status}
    return {
        "item_type": [
            {
                "id": row["item_type_id"],
                "name": row["item_type__name"] or "No type",
                "preset_key": row["item_type__preset_key"] or "",
                "count": row["count"],
            }
            for row in by_type
        ],
        "status": [
            {"value": status.value, "name": status.label, "count": status_counts.get(status.value, 0)}
            for status in ItemStatus
        ],
    }
