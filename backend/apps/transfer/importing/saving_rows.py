"""Turns spreadsheet rows into items, from an uploaded file or the in-app sheet.

The same code runs for the preview and for the real import. The preview
runs inside a transaction that is rolled back, so what people see in the
preview is exactly what will happen.
"""

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.utils import timezone

from apps.access.policies import get_access_profile, visible_storage_nodes
from apps.accounts.models import User
from apps.core.errors import LabFetchError
from apps.items.models import ItemType
from apps.items.services.creation import create_item
from apps.items.services.normalising import normalise_text
from apps.items.services.placement import next_free_slot
from apps.storage.slots import parse_slot_name
from apps.transfer.importing.finding_locations import LocationFinder
from apps.transfer.models import ImportJob

PREVIEW_ROW_LIMIT = 200


@dataclass
class RowResult:
    row_number: int
    name: str = ""
    place: str = ""
    problems: list = field(default_factory=list)
    item_id: int | None = None

    @property
    def is_ok(self):
        return not self.problems


@dataclass
class SheetRow:
    """One row to save: text by import target ("name", "location", "slot", ...).

    default_place is where the row goes when it names no location, as
    (storage_node, (row, column) or None). A pending scan gives its own.
    """

    row_number: int
    values: dict
    default_place: tuple | None = None
    pending_scan_id: int | None = None

    def value(self, target):
        return str(self.values.get(target) or "").strip()


class RowSaver:
    """Checks and saves rows of item details. Used by the import wizard and the sheet."""

    def __init__(self, request, *, event_summary):
        self.request = request
        self.event_summary = event_summary
        self.lab = request.user.lab
        self.profile = get_access_profile(request)
        self.location_finder = LocationFinder(list(visible_storage_nodes(request)))
        self.item_types_by_name = {
            normalise_text(item_type.name): item_type for item_type in ItemType.objects.filter(lab=self.lab)
        }
        self.users_by_email = {user.email: user for user in User.objects.filter(lab=self.lab, is_active=True)}

    def save_rows(self, rows):
        """One RowResult per row. Call inside a transaction; roll it back for a preview."""
        return [self.save_one_row(row) for row in rows]

    def save_one_row(self, row):
        result = RowResult(row_number=row.row_number, name=row.value("name"))
        if not result.name:
            result.problems.append("No name.")
            return result

        storage_node, slot = self.find_place(row, result)
        if result.problems:
            return result

        type_text = row.value("item_type")
        item_type = self.item_types_by_name.get(normalise_text(type_text))
        if type_text and item_type is None:
            result.problems.append(f"No item type called “{type_text}”.")
            return result
        storage_path = storage_node.path if storage_node else None
        if not self.profile.can_on_placed_item(
            "items.add", storage_path=storage_path, item_type_id=item_type.pk if item_type else None
        ):
            result.problems.append("You can't add items there.")
            return result

        try:
            with transaction.atomic():  # A savepoint: one bad row doesn't spoil the others.
                item = create_item(
                    lab=self.lab,
                    actor=self.request.user,
                    name=result.name,
                    item_type=item_type,
                    storage_node=storage_node,
                    slot_row=slot[0] if slot else None,
                    slot_column=slot[1] if slot else None,
                    concentration=row.value("concentration")[:60],
                    quantity=self.read_number(row, "quantity", result),
                    quantity_unit=row.value("quantity_unit")[:20],
                    expiry_date=self.read_date(row, "expiry_date", result),
                    lot_number=row.value("lot_number")[:100],
                    lot_vendor=row.value("lot_vendor")[:150],
                    external_barcode=row.value("external_barcode")[:120],
                    notes=row.value("notes")[:10000],
                    owner=self.users_by_email.get(row.value("owner_email").lower(), self.request.user),
                    aliases=[alias for alias in row.value("aliases").split(",") if alias.strip()],
                    event_summary=self.event_summary,
                )
                if result.problems:
                    raise LabFetchError("; ".join(result.problems))
        except LabFetchError as problem:
            if not result.problems:
                result.problems.append(str(problem.detail))
            return result
        except Exception:
            result.problems.append("This row couldn't be saved (is the barcode already used?).")
            return result

        result.item_id = item.pk
        return result

    def find_place(self, row, result):
        location_text = row.value("location")
        storage_node, default_slot = row.default_place or (None, None)
        if location_text:
            storage_node, problem = self.location_finder.find(location_text)
            default_slot = None
            if problem:
                result.problems.append(problem)
                return None, None
        if storage_node is None:
            return None, None

        result.place = storage_node.name
        if not storage_node.has_slots:
            return storage_node, None

        slot_text = row.value("slot")
        if slot_text:
            slot = parse_slot_name(storage_node, slot_text)
        else:
            slot = default_slot or next_free_slot(storage_node)
        if slot is None:
            result.problems.append(
                f"Slot “{slot_text}” isn't in {storage_node.name}."
                if slot_text
                else f"{storage_node.name} is full."
            )
            return None, None
        result.place = f"{storage_node.name} {slot_text or ''}".strip()
        return storage_node, slot

    def read_number(self, row, target, result):
        text = row.value(target).replace(",", ".")
        if not text:
            return None
        try:
            return Decimal(text)
        except InvalidOperation:
            result.problems.append(f"“{text}” isn't a number.")
            return None

    def read_date(self, row, target, result):
        text = row.value(target)[:10]
        if not text:
            return None
        try:
            return date.fromisoformat(text)
        except ValueError:
            result.problems.append(f"“{text}” isn't a date like 2026-12-31.")
            return None


class ImportRun:
    """An uploaded file's rows, read through the person's column matching."""

    def __init__(self, request, job):
        self.job = job
        self.saver = RowSaver(request, event_summary=f"Imported from {job.file_name}")

    def run(self, *, keep_changes):
        """Returns one RowResult per row. With keep_changes=False nothing is saved."""
        default_place = (self.job.target_storage_node, None) if self.job.target_storage_node else None
        rows = [
            SheetRow(row_number=row_number, values=self.values_by_target(cells), default_place=default_place)
            for row_number, cells in enumerate(self.job.rows, start=2)
        ]
        with transaction.atomic():
            results = self.saver.save_rows(rows)
            if keep_changes:
                self.job.status = ImportJob.STATUS_SAVED
                self.job.saved_at = timezone.now()
                self.job.created_item_ids = [result.item_id for result in results if result.item_id]
                self.job.save(update_fields=["status", "saved_at", "created_item_ids"])
            else:
                transaction.set_rollback(True)
        return results

    def values_by_target(self, cells):
        values = {}
        for column_index, target in self.job.column_mapping.items():
            if target and int(column_index) < len(cells) and target not in values:
                values[target] = cells[int(column_index)]
        return values


def describe_results(results):
    return {
        "total_rows": len(results),
        "rows_ok": sum(result.is_ok for result in results),
        "rows_with_problems": sum(not result.is_ok for result in results),
        "rows": [
            {
                "row_number": result.row_number,
                "name": result.name,
                "place": result.place,
                "problems": result.problems,
            }
            for result in results[:PREVIEW_ROW_LIMIT]
        ],
    }
