"""QR codes as SVG, made on the server from our own data (never from user markup)."""

import io

import qrcode
import qrcode.image.svg


def make_qr_code_svg(text):
    qr_image = qrcode.make(text, image_factory=qrcode.image.svg.SvgPathImage, box_size=10)
    svg_buffer = io.BytesIO()
    qr_image.save(svg_buffer)
    return svg_buffer.getvalue().decode()
