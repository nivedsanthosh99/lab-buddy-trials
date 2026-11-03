"""Filters shared by the item list, search and CSV export."""

from apps.items.models import Item
from apps.items.services.search import filter_by_search_words


def filter_items(items, parameters, user):
    status_filter = parameters.get("status", "in_storage_or_taken_out")
    if status_filter == "in_storage_or_taken_out":
        items = items.filter(status__in=Item.STATUSES_IN_STORAGE)
    elif status_filter != "any":
        items = items.filter(status=status_filter)

    if parameters.get("item_type", "").isdigit():
        items = items.filter(item_type_id=int(parameters["item_type"]))
    if parameters.get("owner") == "me":
        items = items.filter(owner=user)
    if parameters.get("inside", "").isdigit():
        items = items.filter(storage_node__path__contains=f"/{int(parameters['inside'])}/")
    if parameters.get("q"):
        items = filter_by_search_words(items, parameters["q"][:200])
    return items
