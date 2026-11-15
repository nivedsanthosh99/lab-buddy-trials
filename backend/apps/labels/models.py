from django.db import models

from apps.core.models import LabScopedModel


class LabelTemplate(LabScopedModel):
    """A label design: its stock (size and shape), its elements, and how labels sit on a page.

    A "sheet" holds a grid of labels (e.g. an Avery sheet of 21).
    A "roll" prints one label per page, for label printers that accept PDF.
    Elements are positioned in pixels at 96 dpi (see apps/labels/elements.py).
    """

    LAYOUT_SHEET = "sheet"
    LAYOUT_ROLL = "roll"

    name = models.CharField(max_length=100)
    built_in_key = models.CharField(max_length=40, blank=True)
    layout = models.CharField(
        max_length=10, choices=[(LAYOUT_SHEET, "Sheet"), (LAYOUT_ROLL, "Roll")], default=LAYOUT_SHEET
    )

    label_width_mm = models.DecimalField(max_digits=6, decimal_places=2)
    label_height_mm = models.DecimalField(max_digits=6, decimal_places=2)
    page_width_mm = models.DecimalField(max_digits=6, decimal_places=2, default=210)
    page_height_mm = models.DecimalField(max_digits=6, decimal_places=2, default=297)
    columns = models.PositiveSmallIntegerField(default=1)
    rows = models.PositiveSmallIntegerField(default=1)
    margin_top_mm = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    margin_left_mm = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    gap_horizontal_mm = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    gap_vertical_mm = models.DecimalField(max_digits=6, decimal_places=2, default=0)

    stock_key = models.CharField(
        max_length=40, blank=True, help_text="A preset from stock_library.py; empty for a custom size."
    )
    shape = models.CharField(max_length=10, default="rect")
    printable_width_mm = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Wrap labels only: the part before the clear tail.",
    )
    elements = models.JSONField(default=list)
    # The printer's resolution. Codes are drawn so each square is a whole
    # number of printer dots wide: uneven squares are what make small codes unreadable.
    printer_dpi = models.PositiveSmallIntegerField(
        default=300, choices=[(203, "203 dpi"), (300, "300 dpi"), (600, "600 dpi")]
    )
    # Goes up by one with every save, and is written into each print's history.
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    @property
    def labels_per_page(self):
        return 1 if self.layout == self.LAYOUT_ROLL else self.columns * self.rows


class LabelQueueEntry(LabScopedModel):
    """Something waiting to have its label printed: an item, or a box or other location.

    Each person has their own queue. Labels are added from anywhere in the
    app and printed together, as one PDF.
    """

    user = models.ForeignKey("accounts.User", on_delete=models.CASCADE, related_name="+")
    item = models.ForeignKey("items.Item", on_delete=models.CASCADE, null=True, blank=True, related_name="+")
    storage_node = models.ForeignKey(
        "storage.StorageNode", on_delete=models.CASCADE, null=True, blank=True, related_name="+"
    )
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["added_at", "pk"]
        constraints = [
            models.UniqueConstraint(fields=["user", "item"], name="one_queue_entry_per_item"),
            models.UniqueConstraint(fields=["user", "storage_node"], name="one_queue_entry_per_location"),
            models.CheckConstraint(
                condition=models.Q(item__isnull=False, storage_node__isnull=True)
                | models.Q(item__isnull=True, storage_node__isnull=False),
                name="queue_entry_is_item_or_location",
            ),
        ]
