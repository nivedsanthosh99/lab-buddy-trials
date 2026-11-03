"""Draws one label: an optional QR code on the left, text lines on the right."""

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.units import mm
from reportlab.pdfbase.pdfmetrics import stringWidth

INNER_PADDING = 0.8 * mm
FONT_NAME = "Helvetica"
BOLD_FONT_NAME = "Helvetica-Bold"


def draw_label(canvas, *, left, bottom, width, height, lines, qr_text, font_size):
    text_left = left + INNER_PADDING
    if qr_text:
        qr_size = height - 2 * INNER_PADDING
        draw_qr_code(canvas, qr_text, left + INNER_PADDING, bottom + INNER_PADDING, qr_size)
        text_left += qr_size + INNER_PADDING

    text_width = left + width - INNER_PADDING - text_left
    if text_width <= 2 * mm:
        return

    line_height = font_size * 1.15
    lines_that_fit = max(1, int((height - 2 * INNER_PADDING) / line_height))
    first_baseline = bottom + height - INNER_PADDING - font_size
    for line_number, line in enumerate(lines[:lines_that_fit]):
        font_name = BOLD_FONT_NAME if line_number == 0 else FONT_NAME
        canvas.setFont(font_name, font_size)
        canvas.drawString(
            text_left,
            first_baseline - line_number * line_height,
            shorten_to_width(line, font_name, font_size, text_width),
        )


def draw_qr_code(canvas, text, left, bottom, size):
    qr_widget = QrCodeWidget(text, barLevel="M")
    widget_left, widget_bottom, widget_right, widget_top = qr_widget.getBounds()
    drawing = Drawing(
        size,
        size,
        transform=[size / (widget_right - widget_left), 0, 0, size / (widget_top - widget_bottom), 0, 0],
    )
    drawing.add(qr_widget)
    renderPDF.draw(drawing, canvas, left, bottom)


def shorten_to_width(text, font_name, font_size, maximum_width):
    if stringWidth(text, font_name, font_size) <= maximum_width:
        return text
    while text and stringWidth(text + "…", font_name, font_size) > maximum_width:
        text = text[:-1]
    return text + "…"
