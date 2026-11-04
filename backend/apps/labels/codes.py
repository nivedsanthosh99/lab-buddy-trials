"""QR codes, Data Matrix codes and barcodes as module grids or drawings.

Everything is generated here from our own data; no image files are used.
"""

import qrcode
from ppf.datamatrix import DataMatrix
from reportlab.graphics.barcode.code128 import Code128

MAXIMUM_CODE_TEXT = 200


def qr_modules(text):
    """A square grid of True (dark) / False, including the quiet zone."""
    code = qrcode.QRCode(border=1, error_correction=qrcode.constants.ERROR_CORRECT_M)
    code.add_data(text[:MAXIMUM_CODE_TEXT])
    code.make(fit=True)
    return code.get_matrix()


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


def code_svg(kind, text):
    if kind == "qr":
        return modules_to_svg(qr_modules(text))
    if kind == "datamatrix":
        return modules_to_svg(datamatrix_modules(text))
    return barcode_svg(text)
