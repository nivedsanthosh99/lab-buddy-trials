from django.db import models

from apps.core.models import LabScopedModel

LABEL_FIELDS = ["name", "short_id", "date", "owner", "concentration", "type", "location", "lot"]


class LabelTemplate(LabScopedModel):
    """The size and content of a label, and how labels sit on a sheet.

    A "sheet" holds a grid of labels (e.g. an A4 sheet of 189 cryo labels).
    A "roll" prints one label per page, for label printers that accept PDF.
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

    fields = models.JSONField(default=list, help_text=f"Any of: {', '.join(LABEL_FIELDS)}")
    include_qr_code = models.BooleanField(default=True)
    font_size_pt = models.DecimalField(max_digits=4, decimal_places=1, default=6)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    @property
    def labels_per_page(self):
        return 1 if self.layout == self.LAYOUT_ROLL else self.columns * self.rows
