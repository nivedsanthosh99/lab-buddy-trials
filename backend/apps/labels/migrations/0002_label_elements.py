"""Label templates move from a list of fields to a visual layout of elements."""

from django.db import migrations, models

PIXELS_PER_MM = 96 / 25.4


def layout_from_field_list(template):
    """The old templates printed a QR code on the left and lines of text beside it."""
    width_px = float(template.label_width_mm) * PIXELS_PER_MM
    height_px = float(template.label_height_mm) * PIXELS_PER_MM
    padding = 0.8 * PIXELS_PER_MM
    font_size = float(template.font_size_pt)
    elements = []
    text_left = padding
    if template.include_qr_code:
        code_size = height_px - 2 * padding
        elements.append({"id": "qr", "kind": "qr", "x": padding, "y": padding, "width": code_size, "height": code_size, "code_value": "link"})
        text_left += code_size + padding
    line_height = font_size * 96 / 72 * 1.2
    for position, field in enumerate(template.fields):
        top = padding + position * line_height
        if top + line_height > height_px:
            break
        elements.append({
            "id": f"f{position}", "kind": "field", "field": field, "x": text_left, "y": top,
            "width": max(1, width_px - text_left - padding), "height": line_height,
            "font_size": font_size, "bold": position == 0, "mono": field == "short_id", "caps": False, "align": "left",
        })
    return elements


def convert_templates(apps, schema_editor):
    LabelTemplate = apps.get_model("labels", "LabelTemplate")
    for template in LabelTemplate.objects.all():
        template.elements = layout_from_field_list(template)
        template.shape = "rect"
        template.save(update_fields=["elements", "shape"])


class Migration(migrations.Migration):
    dependencies = [("labels", "0001_initial")]

    operations = [
        migrations.AddField("labeltemplate", "stock_key", models.CharField(blank=True, max_length=40, help_text="A preset from stock_library.py; empty for a custom size.")),
        migrations.AddField("labeltemplate", "shape", models.CharField(default="rect", max_length=10)),
        migrations.AddField("labeltemplate", "printable_width_mm", models.DecimalField(blank=True, decimal_places=2, max_digits=6, null=True, help_text="Wrap labels only: the part before the clear tail.")),
        migrations.AddField("labeltemplate", "elements", models.JSONField(default=list)),
        migrations.AddField("labeltemplate", "version", models.PositiveIntegerField(default=1)),
        migrations.RunPython(convert_templates, migrations.RunPython.noop),
        migrations.RemoveField("labeltemplate", "fields"),
        migrations.RemoveField("labeltemplate", "include_qr_code"),
        migrations.RemoveField("labeltemplate", "font_size_pt"),
    ]
