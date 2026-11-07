"""Draws a label's elements onto a PDF page.

Elements are stored in pixels at 96 dpi with the origin at the label's top
left; the PDF uses points (1 px = 0.75 pt) with the origin at the bottom left.
Labels always print black on white.
"""

from reportlab.lib.colors import black, white
from reportlab.pdfbase.pdfmetrics import stringWidth

from apps.labels.codes import code128_barcode, datamatrix_modules, qr_modules, snapped_square_mm

POINTS_PER_PIXEL = 0.75
POINTS_PER_MM = 72 / 25.4
FONTS = {
    (False, False): "Helvetica",
    (True, False): "Helvetica-Bold",
    (False, True): "Courier",
    (True, True): "Courier-Bold",
}


def draw_elements(canvas, elements, content, label_left, label_bottom, label_height, printer_dpi=300):
    for element in elements:
        box = ElementBox(element, label_left, label_bottom, label_height)
        kind = element["kind"]
        if kind == "field":
            draw_text(canvas, box, element, content.values.get(element.get("field", ""), ""))
        elif kind == "text":
            draw_text(canvas, box, element, element.get("text", ""))
        elif kind == "divider":
            canvas.setLineWidth(0.5)
            canvas.line(
                box.left, box.bottom + box.height / 2, box.left + box.width, box.bottom + box.height / 2
            )
        else:
            draw_code(
                canvas,
                box,
                element,
                content.code_values.get(element.get("code_value", "short_id"), ""),
                short_id=content.code_values.get("short_id", ""),
                printer_dpi=printer_dpi,
            )


class ElementBox:
    """An element's rectangle in PDF points."""

    def __init__(self, element, label_left, label_bottom, label_height):
        self.width = element["width"] * POINTS_PER_PIXEL
        self.height = element["height"] * POINTS_PER_PIXEL
        self.left = label_left + element["x"] * POINTS_PER_PIXEL
        self.bottom = label_bottom + label_height - element["y"] * POINTS_PER_PIXEL - self.height

    @classmethod
    def strip_below(cls, box, height):
        """The bottom strip of a box, used for the text under a code."""
        strip = cls.__new__(cls)
        strip.left, strip.width, strip.bottom, strip.height = box.left, box.width, box.bottom, height
        return strip


def draw_text(canvas, box, element, text, font_size=None):
    if not text:
        return
    font_size = font_size or element.get("font_size", 7)
    font_name = FONTS[(bool(element.get("bold")), bool(element.get("mono")))]
    text = text.upper() if element.get("caps") else text
    text = shorten_to_width(text, font_name, font_size, box.width)
    # Vertically centred in the element's box, as in the designer.
    baseline = box.bottom + (box.height - font_size) / 2 + font_size * 0.22
    canvas.setFillColor(black)
    canvas.setFont(font_name, font_size)
    align = element.get("align", "left")
    if align == "center":
        canvas.drawCentredString(box.left + box.width / 2, baseline, text)
    elif align == "right":
        canvas.drawRightString(box.left + box.width, baseline, text)
    else:
        canvas.drawString(box.left, baseline, text)


def draw_code(canvas, box, element, value, short_id="", printer_dpi=300):
    text_size = element.get("font_size", 7) * 0.6
    text_space = text_size * 1.3 if element.get("show_code_text") else 0
    code_height = box.height - text_space
    if element["kind"] == "barcode":
        draw_barcode(canvas, box, value, code_height, text_space)
    else:
        side_mm = min(box.width, code_height) / POINTS_PER_MM
        modules = qr_modules(value, side_mm) if element["kind"] == "qr" else datamatrix_modules(value)
        draw_modules(canvas, modules, box, code_height, text_space, printer_dpi)
    if text_space:
        # Under the code, the short ID: people read that, not a long link.
        draw_text(
            canvas,
            ElementBox.strip_below(box, text_space),
            {"mono": True, "align": "center"},
            short_id or value,
            font_size=text_size,
        )


def draw_modules(canvas, modules, box, code_height, text_space, printer_dpi=300):
    """A 2D code, centred in its box, with every square a whole number of printer dots."""
    available = min(box.width, code_height)
    square_mm, _ = snapped_square_mm(available / POINTS_PER_MM, len(modules), printer_dpi)
    module_size = square_mm * POINTS_PER_MM
    side = module_size * len(modules)
    # Start on the printer's dot grid, so squares don't straddle two dots.
    dot = 72 / printer_dpi
    left = round((box.left + (box.width - side) / 2) / dot) * dot
    top = round((box.bottom + text_space + code_height - (code_height - side) / 2) / dot) * dot
    canvas.setFillColor(white)
    canvas.rect(left, top - side, side, side, stroke=0, fill=1)
    canvas.setFillColor(black)
    # Each run of dark squares in a row is one rectangle, so no hairline gaps
    # appear between neighbouring squares when a tiny code is printed.
    for row_number, row in enumerate(modules):
        for run_start, run_length in dark_runs(row):
            canvas.rect(
                left + run_start * module_size,
                top - (row_number + 1) * module_size,
                run_length * module_size,
                module_size,
                stroke=0,
                fill=1,
            )


def dark_runs(row):
    """(start, length) of each unbroken stretch of dark squares in a row."""
    runs, run_start = [], None
    for column_number, is_dark in enumerate([*row, False]):
        if is_dark and run_start is None:
            run_start = column_number
        elif not is_dark and run_start is not None:
            runs.append((run_start, column_number - run_start))
            run_start = None
    return runs


def draw_barcode(canvas, box, value, code_height, text_space):
    # Measure the code at 1 point per bar, then stretch it to the element's width.
    width_in_bars = code128_barcode(value, bar_height_points=code_height, bar_width=1).width
    barcode = code128_barcode(value, bar_height_points=code_height, bar_width=box.width / width_in_bars)
    barcode.drawOn(canvas, box.left, box.bottom + text_space)


def shorten_to_width(text, font_name, font_size, maximum_width):
    if stringWidth(text, font_name, font_size) <= maximum_width:
        return text
    while text and stringWidth(text + "…", font_name, font_size) > maximum_width:
        text = text[:-1]
    return text + "…"
