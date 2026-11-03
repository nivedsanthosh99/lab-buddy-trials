"""Makes "Tris-HCl", "tris hcl" and "TRIS_HCl" all match each other."""

import re
import unicodedata

SEPARATORS = re.compile(r"[\s\-_./,;:()\[\]]+")


def normalise_text(text):
    text_without_accents = unicodedata.normalize("NFKD", text or "")
    text_without_accents = "".join(
        character for character in text_without_accents if not unicodedata.combining(character)
    )
    return SEPARATORS.sub(" ", text_without_accents.casefold()).strip()


def build_search_text(item):
    searchable_parts = [item.name, item.short_id, item.external_barcode, item.notes, item.concentration]
    searchable_parts += [alias.text for alias in item.aliases.all()] if item.pk else []
    searchable_parts += [str(value) for value in (item.field_values or {}).values()]
    if item.lot_id:
        searchable_parts += [item.lot.lot_number, item.lot.catalog_number, item.lot.vendor]
    # The leading and trailing spaces let a search match whole words too.
    return f" {normalise_text(' '.join(part for part in searchable_parts if part))} "


def refresh_search_text(item):
    from apps.items.models import Item

    Item.objects.filter(pk=item.pk).update(search_text=build_search_text(item))
