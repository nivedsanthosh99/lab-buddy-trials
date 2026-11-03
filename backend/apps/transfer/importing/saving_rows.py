"""Turns spreadsheet rows into items.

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


class ImportRun:
    def __init__(self, request, job):
        self.request = request
        self.job = job
        self.lab = request.user.lab
        self.profile = get_access_profile(request)
        self.location_finder = LocationFinder(list(visible_storage_nodes(request)))
        self.item_types_by_name = {
            normalise_text(item_type.name): item_type for item_type in ItemType.objects.filter(lab=self.lab)
        }
        self.users_by_email = {user.email: user for user in User.objects.filter(lab=self.lab, is_active=True)}

    def run(self, *, keep_changes):
        """Returns one RowResult per row. With keep_changes=False nothing is saved."""
        with transaction.atomic():
            results = [
                self.import_one_row(row_number, row) for row_number, row in enumerate(self.job.rows, start=2)
            ]
            if keep_changes:
                self.job.status = ImportJob.STATUS_SAVED
                self.job.saved_at = timezone.now()
                self.job.created_item_ids = [result.item_id for result in results if result.item_id]
                self.job.save(update_fields=["status", "saved_at", "created_item_ids"])
            else:
                transaction.set_rollback(True)
        return results

    def value(self, row, target):
        for column_index, mapped_target in self.job.column_mapping.items():
            if mapped_target == target and int(column_index) < len(row):
                return row[int(column_index)].strip()
        return ""

    def import_one_row(self, row_number, row):
        result = RowResult(row_number=row_number, name=self.value(row, "name"))
        if not result.name:
            result.problems.append("No name.")
            return result

        storage_node, slot = self.find_place(row, result)
        if result.problems:
            return result

        item_type = self.item_types_by_name.get(normalise_text(self.value(row, "item_type")))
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
                    concentration=self.value(row, "concentration")[:60],
                    quantity=self.read_number(row, "quantity", result),
                    quantity_unit=self.value(row, "quantity_unit")[:20],
                    expiry_date=self.read_date(row, "expiry_date", result),
                    lot_number=self.value(row, "lot_number")[:100],
                    lot_vendor=self.value(row, "lot_vendor")[:150],
                    external_barcode=self.value(row, "external_barcode")[:120],
                    notes=self.value(row, "notes")[:10000],
                    owner=self.users_by_email.get(self.value(row, "owner_email").lower(), self.request.user),
                    aliases=[alias for alias in self.value(row, "aliases").split(",") if alias.strip()],
                    event_summary=f"Imported from {self.job.file_name}",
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
        location_text = self.value(row, "location")
        storage_node = self.job.target_storage_node
        if location_text:
            storage_node, problem = self.location_finder.find(location_text)
            if problem:
                result.problems.append(problem)
                return None, None
        if storage_node is None:
            return None, None

        result.place = storage_node.name
        if not storage_node.has_slots:
            return storage_node, None

        slot_text = self.value(row, "slot")
        slot = parse_slot_name(storage_node, slot_text) if slot_text else next_free_slot(storage_node)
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
        text = self.value(row, target).replace(",", ".")
        if not text:
            return None
        try:
            return Decimal(text)
        except InvalidOperation:
            result.problems.append(f"“{text}” isn't a number.")
            return None

    def read_date(self, row, target, result):
        text = self.value(row, target)[:10]
        if not text:
            return None
        try:
            return date.fromisoformat(text)
        except ValueError:
            result.problems.append(f"“{text}” isn't a date like 2026-12-31.")
            return None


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
