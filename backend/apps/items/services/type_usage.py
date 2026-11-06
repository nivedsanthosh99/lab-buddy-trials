"""How much each item type and extra field is used, to warn before changing them."""

from collections import Counter, defaultdict

from apps.items.models import Item


def item_type_usage(lab):
    """{type id: {"item_count": n, "values_by_key": {field key: items with a value}}}.

    Items in the trash count too: their values come back with them.
    """
    item_counts = Counter()
    values_by_type = defaultdict(Counter)
    rows = Item.objects.filter(lab=lab, item_type__isnull=False).values_list("item_type_id", "field_values")
    for item_type_id, field_values in rows:
        item_counts[item_type_id] += 1
        for key, value in (field_values or {}).items():
            if value not in (None, ""):
                values_by_type[item_type_id][key] += 1
    return {
        type_id: {"item_count": item_counts[type_id], "values_by_key": dict(values_by_type[type_id])}
        for type_id in item_counts
    }


def items_with_value(item_type, key):
    return item_type_usage(item_type.lab).get(item_type.pk, {}).get("values_by_key", {}).get(key, 0)


def choices_in_use(item_type, key, choices):
    """Which of `choices` some item of this type has chosen."""
    used = set()
    for field_values in Item.objects.filter(item_type=item_type).values_list("field_values", flat=True):
        value = (field_values or {}).get(key)
        if value in choices:
            used.add(value)
    return used
