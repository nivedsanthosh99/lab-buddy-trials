"""Guesses which spreadsheet column means what, from its header."""

from apps.items.services.normalising import normalise_text

IMPORT_TARGETS = {
    "name": "Name",
    "item_type": "Type",
    "location": "Location (Freezer › Rack › Box)",
    "slot": "Slot (e.g. A1)",
    "concentration": "Concentration",
    "quantity": "Quantity",
    "quantity_unit": "Unit",
    "expiry_date": "Expiry date",
    "lot_number": "Lot number",
    "lot_vendor": "Vendor",
    "external_barcode": "Barcode",
    "owner_email": "Owner email",
    "aliases": "Other names (comma separated)",
    "notes": "Notes",
}

HEADER_SYNONYMS = {
    "name": ["name", "sample", "sample name", "label", "item", "description", "plasmid", "id name"],
    "item_type": ["type", "category", "kind", "sample type"],
    "location": ["location", "box", "position path", "where", "storage"],
    "slot": ["slot", "position", "well", "pos"],
    "concentration": ["concentration", "conc", "conc."],
    "quantity": ["quantity", "amount", "qty", "volume", "vol"],
    "quantity_unit": ["unit", "units"],
    "expiry_date": ["expiry", "expiry date", "expiration", "expires", "exp date", "best before"],
    "lot_number": ["lot", "lot number", "lot no", "batch"],
    "lot_vendor": ["vendor", "supplier", "manufacturer", "company"],
    "external_barcode": ["barcode", "tube barcode", "2d barcode"],
    "owner_email": ["owner", "owner email", "email", "made by"],
    "aliases": ["aliases", "alias", "other names", "synonyms"],
    "notes": ["notes", "note", "comments", "comment", "remarks"],
}


def suggest_column_mapping(headers):
    """{"0": "name", "3": "slot", …}. Each target is used at most once."""
    suggested_mapping = {}
    used_targets = set()
    for column_index, header in enumerate(headers):
        normalised_header = normalise_text(header)
        for target, synonyms in HEADER_SYNONYMS.items():
            if target not in used_targets and normalised_header in synonyms:
                suggested_mapping[str(column_index)] = target
                used_targets.add(target)
                break
    return suggested_mapping
