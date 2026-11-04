from django.conf import settings
from django.db import models

from apps.core.models import LabScopedModel
from apps.core.visibility import Visibility


class StorageKind(models.TextChoices):
    FREEZER = "freezer", "Freezer"
    FRIDGE = "fridge", "Fridge"
    DEWAR = "dewar", "Liquid nitrogen dewar"
    CABINET = "cabinet", "Cabinet"
    ROOM = "room", "Room"
    RACK = "rack", "Rack"
    SHELF = "shelf", "Shelf"
    DRAWER = "drawer", "Drawer"
    BOX = "box", "Box (with slots)"
    POUCH = "pouch", "Pouch or bag (no slots)"
    OTHER = "other", "Other"


CONTAINER_KINDS = {StorageKind.BOX, StorageKind.POUCH}
UNIT_KINDS = {
    StorageKind.FREEZER,
    StorageKind.FRIDGE,
    StorageKind.DEWAR,
    StorageKind.CABINET,
    StorageKind.ROOM,
}


class ChildLayout(models.TextChoices):
    """How the locations inside this one are drawn: shelves stack, racks stand side by side."""

    VERTICAL = "vertical", "Top to bottom"
    HORIZONTAL = "horizontal", "Side by side"


class SlotNaming(models.TextChoices):
    LETTER_AND_NUMBER = "letter_number", "A1, A2 … (row letter, column number)"
    NUMBERS = "numbers", "1, 2, 3 … (counting across rows)"


class StorageNode(LabScopedModel):
    """Any place things are kept: a freezer, a rack inside it, a box in the rack.

    Nodes form a tree of any depth. ``path`` lists the IDs from the top,
    for example ``/4/17/52/``, which makes "everything inside node 17" a
    simple prefix search.
    """

    parent = models.ForeignKey(
        "self", on_delete=models.PROTECT, null=True, blank=True, related_name="children"
    )
    path = models.CharField(max_length=500, db_index=True, editable=False)
    depth = models.PositiveSmallIntegerField(default=0, editable=False)

    name = models.CharField(max_length=150)
    kind = models.CharField(max_length=20, choices=StorageKind.choices, default=StorageKind.BOX)
    short_id = models.CharField(max_length=12, unique=True, editable=False)
    temperature_label = models.CharField(max_length=40, blank=True, help_text="For example “−80 °C”.")
    notes = models.TextField(blank=True, max_length=5000)
    sort_order = models.PositiveIntegerField(default=0)

    # Where this location sits inside its parent, for the layout builder. Empty
    # means "after the others, in the parent's direction" (see layout.py).
    grid_row = models.PositiveSmallIntegerField(null=True, blank=True)
    grid_column = models.PositiveSmallIntegerField(null=True, blank=True)
    child_layout = models.CharField(max_length=12, choices=ChildLayout.choices, blank=True)

    # Only boxes have a grid. A pouch holds items without positions.
    rows = models.PositiveSmallIntegerField(null=True, blank=True)
    columns = models.PositiveSmallIntegerField(null=True, blank=True)
    slot_naming = models.CharField(
        max_length=20, choices=SlotNaming.choices, default=SlotNaming.LETTER_AND_NUMBER
    )
    usual_item_type = models.ForeignKey(
        "items.ItemType",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
        help_text="New items in this box get this type unless another is chosen.",
    )

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    owner_group = models.ForeignKey(
        "access.Group", on_delete=models.SET_NULL, null=True, blank=True, related_name="owned_storage"
    )
    visibility = models.CharField(max_length=20, choices=Visibility.choices, default=Visibility.ORGANIZATION)
    visible_groups = models.ManyToManyField("access.Group", blank=True, related_name="visible_storage")

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    archived_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name

    @property
    def has_slots(self):
        return self.kind == StorageKind.BOX and bool(self.rows) and bool(self.columns)

    @property
    def capacity(self):
        return self.rows * self.columns if self.has_slots else None

    @property
    def ancestor_ids(self):
        return [int(part) for part in self.path.strip("/").split("/") if part][:-1]
