from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.core.models import LabScopedModel
from apps.core.visibility import Visibility


class ItemType(LabScopedModel):
    """Plasmid, cell line, antibody, chemical… Each type can add optional fields."""

    name = models.CharField(max_length=100)
    preset_key = models.CharField(max_length=40, blank=True)
    description = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        constraints = [models.UniqueConstraint(fields=["lab", "name"], name="unique_item_type_name")]

    def __str__(self):
        return self.name


class FieldKind(models.TextChoices):
    TEXT = "text", "Text"
    LONG_TEXT = "long_text", "Long text"
    NUMBER = "number", "Number"
    DATE = "date", "Date"
    CHOICE = "choice", "Choice from a list"
    LINK = "link", "Web link"


class FieldDefinition(models.Model):
    """An optional extra field for one item type, e.g. "Passage" for cell lines."""

    item_type = models.ForeignKey(ItemType, on_delete=models.CASCADE, related_name="field_definitions")
    key = models.SlugField(max_length=50)
    label = models.CharField(max_length=100)
    kind = models.CharField(max_length=20, choices=FieldKind.choices, default=FieldKind.TEXT)
    choices = models.JSONField(default=list, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "label"]
        constraints = [models.UniqueConstraint(fields=["item_type", "key"], name="unique_field_key")]


class Lot(LabScopedModel):
    """A manufacturer's lot. Created automatically when someone types a lot number."""

    lot_number = models.CharField(max_length=100)
    vendor = models.CharField(max_length=150, blank=True)
    catalog_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["lab", "vendor", "lot_number"], name="unique_lot_per_vendor")
        ]


class ItemStatus(models.TextChoices):
    IN_STORAGE = "in_storage", "In storage"
    TAKEN_OUT = "taken_out", "Taken out"
    USED_UP = "used_up", "Used up"
    DISPOSED = "disposed", "Disposed"


class Item(LabScopedModel):
    """One tube, bottle, vial or pack. Only the name is required."""

    STATUSES_IN_STORAGE = [ItemStatus.IN_STORAGE, ItemStatus.TAKEN_OUT]

    name = models.CharField(max_length=200)
    item_type = models.ForeignKey(
        ItemType, on_delete=models.SET_NULL, null=True, blank=True, related_name="items"
    )
    short_id = models.CharField(max_length=12, unique=True, editable=False)
    external_barcode = models.CharField(
        max_length=120, blank=True, help_text="A barcode already printed on the tube."
    )

    # Where it is. A taken-out item keeps its slot so it can be put back.
    storage_node = models.ForeignKey(
        "storage.StorageNode", on_delete=models.PROTECT, null=True, blank=True, related_name="items"
    )
    slot_row = models.PositiveSmallIntegerField(null=True, blank=True)
    slot_column = models.PositiveSmallIntegerField(null=True, blank=True)
    shares_slot = models.BooleanField(default=False, help_text="Rare: two tubes in one slot.")
    status = models.CharField(max_length=20, choices=ItemStatus.choices, default=ItemStatus.IN_STORAGE)

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="owned_items")
    concentration = models.CharField(max_length=60, blank=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True)
    quantity_unit = models.CharField(max_length=20, blank=True)
    low_stock_threshold = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    lot = models.ForeignKey(Lot, on_delete=models.SET_NULL, null=True, blank=True, related_name="items")
    made_from = models.ForeignKey(
        "self", on_delete=models.SET_NULL, null=True, blank=True, related_name="made_into"
    )
    is_aliquot = models.BooleanField(default=False)
    notes = models.TextField(blank=True, max_length=10000)
    field_values = models.JSONField(default=dict, blank=True)

    visibility = models.CharField(max_length=20, choices=Visibility.choices, default=Visibility.ORGANIZATION)
    visible_groups = models.ManyToManyField("access.Group", blank=True, related_name="visible_items")

    # Normalised copy of name, aliases, notes and fields, for fast search.
    search_text = models.TextField(blank=True, editable=False)

    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    deleted_at = models.DateTimeField(null=True, blank=True, help_text="Set when moved to the trash.")
    deleted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name="+"
    )

    class Meta:
        ordering = ["name"]
        constraints = [
            # One item per slot, unless it is marked as sharing the slot.
            models.UniqueConstraint(
                fields=["storage_node", "slot_row", "slot_column"],
                condition=Q(
                    deleted_at__isnull=True,
                    shares_slot=False,
                    slot_row__isnull=False,
                    status__in=["in_storage", "taken_out"],
                ),
                name="one_item_per_slot",
            ),
            models.UniqueConstraint(
                fields=["lab", "external_barcode"],
                condition=~Q(external_barcode=""),
                name="unique_external_barcode",
            ),
        ]

    def __str__(self):
        return self.name

    @property
    def is_in_storage(self):
        return self.status in self.STATUSES_IN_STORAGE

    @property
    def is_low_on_stock(self):
        return (
            self.quantity is not None
            and self.low_stock_threshold is not None
            and self.quantity <= self.low_stock_threshold
        )


class ItemAlias(models.Model):
    """Another name people search for, e.g. "PBS" for "Phosphate buffered saline"."""

    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name="aliases")
    text = models.CharField(max_length=200)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["item", "text"], name="unique_alias_per_item")]
