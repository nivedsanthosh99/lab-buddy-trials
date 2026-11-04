import datetime

import pytest

from apps.items.models import Item
from apps.items.services.creation import create_item
from apps.labels.built_in_templates import BUILT_IN_LABEL_TEMPLATES
from apps.labels.models import LabelTemplate
from apps.labels.pdf.label_content import item_label
from apps.labels.pdf.sheet_layout import label_positions


@pytest.fixture
def tube(lab, owner, freezer_with_box):
    box = freezer_with_box[2]
    return create_item(
        lab=lab,
        actor=owner,
        name="pUC19 miniprep",
        storage_node=box,
        slot_row=2,
        slot_column=3,
        lot_number="88412",
    )


def print_labels(client, template, **request):
    return client.post("/api/labels/print/", {"template": template.pk, **request}, format="json")


@pytest.mark.parametrize("template_key", list(BUILT_IN_LABEL_TEMPLATES))
def test_every_built_in_template_prints(lab, owner, tube, client_for, template_key):
    template = LabelTemplate.objects.get(lab=lab, built_in_key=template_key)
    assert template.elements, "Built-in templates ship with real layouts, never empty ones."
    response = print_labels(client_for(owner), template, item_ids=[tube.pk])
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF")


def test_labels_skip_items_the_person_cannot_see(lab, owner, tube, freezer_with_box, make_person, client_for):
    box = freezer_with_box[2]
    private = create_item(
        lab=lab,
        actor=owner,
        name="Private",
        storage_node=box,
        slot_row=1,
        slot_column=2,
        visibility="private",
    )
    researcher = client_for(make_person("Rae Researcher", "researcher"))
    template = LabelTemplate.objects.get(lab=lab, built_in_key="cryo_vial_2d")
    assert print_labels(researcher, template, item_ids=[tube.pk, private.pk]).status_code == 200
    assert print_labels(researcher, template, item_ids=[private.pk]).status_code == 400


def test_printing_records_the_template_version(lab, owner, tube, client_for):
    template = LabelTemplate.objects.get(lab=lab, built_in_key="box_bottle")
    print_labels(client_for(owner), template, item_ids=[tube.pk])
    event = tube.events.get(kind="item.label_printed")
    assert event.details == {"template_id": template.pk, "template_version": 1, "copies": 1}


def test_label_values_match_the_item(tube):
    content = item_label(tube, qr_link="https://lab.example/q/" + tube.short_id)
    assert content.values["slot"] == "B3"
    assert content.values["box"] == "Box 1"
    assert content.values["lot"] == "Lot 88412"
    assert content.code_values == {
        "link": f"https://lab.example/q/{tube.short_id}",
        "short_id": tube.short_id,
    }


def test_label_date_uses_the_lab_time_zone(lab, owner, settings):
    """Added at 00:30 in India is still the day before in UTC; the label must show India's date."""
    settings.TIME_ZONE = "Asia/Kolkata"
    item = create_item(lab=lab, actor=owner, name="Late-night tube")
    Item.objects.filter(pk=item.pk).update(
        created_at=datetime.datetime(2026, 3, 9, 19, 0, tzinfo=datetime.UTC)
    )
    item.refresh_from_db()
    assert item_label(item, qr_link="").values["date"] == "2026-03-10"


def test_skipping_used_labels_on_a_sheet(lab):
    template = LabelTemplate.objects.get(lab=lab, built_in_key="cryo_sheet")
    first_position = label_positions(template, 1, skip_first=6)[0]
    assert first_position.page_number == 0
    assert first_position.top_mm == float(
        template.margin_top_mm + template.label_height_mm + template.gap_vertical_mm
    )


def test_box_labels(lab, owner, tube, freezer_with_box, client_for):
    box = freezer_with_box[2]
    template = LabelTemplate.objects.get(lab=lab, built_in_key="box_lid")
    response = print_labels(
        client_for(owner), template, whole_box=box.pk, storage_node_ids=[box.pk], copies=2
    )
    assert response.status_code == 200
