"""Draws a box as a printable grid: one square per slot with the item name."""

import io

from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.pdfgen.canvas import Canvas

from apps.storage.slots import row_letters

PAGE_MARGIN = 15 * mm
HEADER_HEIGHT = 18 * mm


def draw_box_map(node, visible_items, all_taken_slots):
    buffer = io.BytesIO()
    page_width, page_height = landscape(A4)
    canvas = Canvas(buffer, pagesize=(page_width, page_height))
    canvas.setTitle(f"Box map: {node.name}")

    canvas.setFont("Helvetica-Bold", 16)
    canvas.drawString(PAGE_MARGIN, page_height - PAGE_MARGIN, node.name)
    canvas.setFont("Helvetica", 9)
    canvas.drawString(
        PAGE_MARGIN, page_height - PAGE_MARGIN - 12, f"ID {node.short_id}   {node.temperature_label}"
    )

    if not node.has_slots:
        draw_item_list(canvas, visible_items, page_height - PAGE_MARGIN - HEADER_HEIGHT)
    else:
        draw_grid(canvas, node, visible_items, all_taken_slots, page_width, page_height)

    canvas.showPage()
    canvas.save()
    return buffer.getvalue()


def draw_grid(canvas, node, visible_items, all_taken_slots, page_width, page_height):
    label_gutter = 8 * mm
    available_width = page_width - 2 * PAGE_MARGIN - label_gutter
    available_height = page_height - 2 * PAGE_MARGIN - HEADER_HEIGHT - label_gutter
    cell_size = min(available_width / node.columns, available_height / node.rows)
    grid_left = PAGE_MARGIN + label_gutter
    grid_top = page_height - PAGE_MARGIN - HEADER_HEIGHT - label_gutter

    names_by_slot = {(item.slot_row, item.slot_column): item.name for item in visible_items}

    canvas.setFont("Helvetica-Bold", 8)
    for column in range(1, node.columns + 1):
        canvas.drawCentredString(grid_left + (column - 0.5) * cell_size, grid_top + 2 * mm, str(column))
    for row in range(1, node.rows + 1):
        canvas.drawRightString(grid_left - 2 * mm, grid_top - (row - 0.5) * cell_size, row_letters(row))

    font_size = max(4, min(7, cell_size / 7))
    for row in range(1, node.rows + 1):
        for column in range(1, node.columns + 1):
            cell_left = grid_left + (column - 1) * cell_size
            cell_bottom = grid_top - row * cell_size
            canvas.rect(cell_left, cell_bottom, cell_size, cell_size)
            slot = (row, column)
            if slot in names_by_slot:
                draw_wrapped_text(canvas, names_by_slot[slot], cell_left, cell_bottom, cell_size, font_size)
            elif slot in all_taken_slots:
                canvas.setFont("Helvetica-Oblique", font_size)
                canvas.drawCentredString(cell_left + cell_size / 2, cell_bottom + cell_size / 2, "(in use)")


def draw_wrapped_text(canvas, text, cell_left, cell_bottom, cell_size, font_size):
    canvas.setFont("Helvetica", font_size)
    characters_per_line = max(4, int(cell_size / (font_size * 0.55)))
    lines = [text[start : start + characters_per_line] for start in range(0, len(text), characters_per_line)][
        :4
    ]
    line_height = font_size * 1.15
    first_line_y = cell_bottom + cell_size / 2 + (len(lines) - 1) * line_height / 2
    for line_number, line in enumerate(lines):
        canvas.drawCentredString(cell_left + cell_size / 2, first_line_y - line_number * line_height, line)


def draw_item_list(canvas, visible_items, start_y):
    canvas.setFont("Helvetica", 10)
    line_y = start_y
    for item in visible_items:
        if line_y < PAGE_MARGIN:
            canvas.showPage()
            canvas.setFont("Helvetica", 10)
            line_y = A4[0] - PAGE_MARGIN
        canvas.drawString(PAGE_MARGIN, line_y, f"{item.short_id}   {item.name}")
        line_y -= 14
