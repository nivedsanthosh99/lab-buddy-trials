"""QR codes, Data Matrix codes and barcodes as module grids or drawings.

Everything is generated here from our own data; no image files are used.
"""

import qrcode
from ppf.datamatrix import DataMatrix
from reportlab.graphics.barcode.code128 import Code128

MAXIMUM_CODE_TEXT = 200

# Below this size every square counts: low error correction means fewer, bigger
# squares, which print and scan far better than a dense code. Above it there is
# room for medium correction, which survives scratches and frost.
SMALL_CODE_MM = 15


def qr_modules(text, side_mm=None):
    """A square grid of True (dark) / False, with a one-square quiet zone.

    The smallest possible code is chosen for the text: the library picks the
    most compact encoding, and links are written so they can use the compact
    capital-letters mode (see qr_links.py).
    """
    is_small = side_mm is not None and side_mm < SMALL_CODE_MM
    correction = qrcode.constants.ERROR_CORRECT_L if is_small else qrcode.constants.ERROR_CORRECT_M
    code = qrcode.QRCode(border=1, error_correction=correction)
    code.add_data(text[:MAXIMUM_CODE_TEXT])
    code.make(fit=True)
    return code.get_matrix()


def code_module_count(kind, text, side_mm=None):
    """How many squares across a 2D code is, quiet zone included. None for barcodes."""
    if kind == "qr":
        return len(qr_modules(text, side_mm))
    if kind == "datamatrix":
        return len(datamatrix_modules(text))
    return None


def datamatrix_modules(text):
    """Data Matrix: the standard for cryovial caps, and the only code that fits on one."""
    return [[bool(module) for module in row] for row in DataMatrix(text[:MAXIMUM_CODE_TEXT]).matrix]


def modules_to_svg(modules):
    size = len(modules)
    dark_squares = "".join(
        f"M{column},{row}h1v1h-1z"
        for row, row_modules in enumerate(modules)
        for column, is_dark in enumerate(row_modules)
        if is_dark
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="crispEdges">'
        f'<rect width="{size}" height="{size}" fill="#fff"/><path d="{dark_squares}" fill="#000"/></svg>'
    )


def code128_barcode(text, bar_height_points, bar_width=0.6):
    return Code128(
        text[:MAXIMUM_CODE_TEXT] or " ",
        barHeight=bar_height_points,
        barWidth=bar_width,
        quiet=False,
        humanReadable=False,
    )


def code128_stripes(text):
    """Code 128 as (is_bar, width) stripes. ReportLab writes it as letters:
    a capital is a bar, lowercase a gap, and A = 1 unit wide, B = 2, and so on."""
    barcode = code128_barcode(text, bar_height_points=10, bar_width=1)
    barcode.validate()
    barcode.encode()
    barcode.decompose()
    return [(letter.isupper(), ord(letter.lower()) - ord("a") + 1) for letter in barcode.decomposed]


def barcode_svg(text):
    stripes = code128_stripes(text)
    total_width = sum(width for _, width in stripes)
    bars, position = [], 0
    for is_bar, width in stripes:
        if is_bar:
            bars.append(f"M{position},0h{width}v40h-{width}z")
        position += width
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total_width} 40" preserveAspectRatio="none" shape-rendering="crispEdges">'
        f'<rect width="{total_width}" height="40" fill="#fff"/><path d="{"".join(bars)}" fill="#000"/></svg>'
    )


def code_svg(kind, text, side_mm=None):
    if kind == "qr":
        return modules_to_svg(qr_modules(text, side_mm))
    if kind == "datamatrix":
        return modules_to_svg(datamatrix_modules(text))
    return barcode_svg(text)
