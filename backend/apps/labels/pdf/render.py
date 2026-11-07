import io

from reportlab.lib.units import mm
from reportlab.pdfgen.canvas import Canvas

from apps.labels.pdf.drawing import draw_elements
from apps.labels.pdf.sheet_layout import label_positions


def render_labels_pdf(template, label_contents, *, skip_first=0):
    """A PDF with one label per entry in ``label_contents``, laid out by the template."""
    page_width = float(template.page_width_mm) * mm
    page_height = float(template.page_height_mm) * mm
    label_height = float(template.label_height_mm) * mm

    buffer = io.BytesIO()
    canvas = Canvas(buffer, pagesize=(page_width, page_height))
    canvas.setTitle(f"Labels: {template.name} (version {template.version})")

    current_page = 0
    positions = label_positions(template, len(label_contents), skip_first)
    for content, position in zip(label_contents, positions, strict=True):
        while position.page_number > current_page:
            canvas.showPage()
            current_page += 1
        draw_elements(
            canvas,
            template.elements,
            content,
            label_left=position.left_mm * mm,
            label_bottom=page_height - position.top_mm * mm - label_height,
            label_height=label_height,
            printer_dpi=template.printer_dpi,
        )

    canvas.showPage()
    canvas.save()
    return buffer.getvalue()
