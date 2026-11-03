"""Where each label sits on a page, in millimetres from the top-left corner."""

from dataclasses import dataclass


@dataclass(frozen=True)
class LabelPosition:
    page_number: int
    left_mm: float
    top_mm: float


def label_positions(template, label_count, skip_first=0):
    """Positions for ``label_count`` labels, leaving ``skip_first`` spots empty.

    ``skip_first`` lets people reuse a half-used sheet: if the first 12
    labels are gone, printing starts at label 13.
    """
    labels_per_page = template.labels_per_page
    positions = []
    for label_index in range(skip_first, skip_first + label_count):
        page_number, index_on_page = divmod(label_index, labels_per_page)
        row, column = divmod(index_on_page, template.columns if template.layout == "sheet" else 1)
        left_mm = float(template.margin_left_mm) + column * float(
            template.label_width_mm + template.gap_horizontal_mm
        )
        top_mm = float(template.margin_top_mm) + row * float(
            template.label_height_mm + template.gap_vertical_mm
        )
        positions.append(LabelPosition(page_number, left_mm, top_mm))
    return positions
