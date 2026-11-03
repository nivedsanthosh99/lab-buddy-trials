from apps.items.models import Lot


def find_or_create_lot(*, lab, lot_number, vendor="", catalog_number="", expiry_date=None):
    """Typing a lot number is enough; the Lot record is made behind the scenes."""
    lot_number = (lot_number or "").strip()
    if not lot_number:
        return None
    lot, created = Lot.objects.get_or_create(
        lab=lab,
        vendor=(vendor or "").strip(),
        lot_number=lot_number,
        defaults={"catalog_number": (catalog_number or "").strip(), "expiry_date": expiry_date},
    )
    if not created and expiry_date and not lot.expiry_date:
        lot.expiry_date = expiry_date
        lot.save(update_fields=["expiry_date"])
    return lot
