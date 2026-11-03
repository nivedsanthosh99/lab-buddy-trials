from apps.items.services.creation import create_item
from apps.labels.models import LabelTemplate
from apps.labels.pdf.sheet_layout import label_positions


def test_labels_print_as_pdf_and_skip_items_the_person_cannot_see(
    lab, owner, freezer_with_box, make_person, client_for
):
    box = freezer_with_box[2]
    visible = create_item(lab=lab, actor=owner, name="Shared", storage_node=box, slot_row=1, slot_column=1)
    researcher = make_person("Rae Researcher", "researcher")
    private = create_item(
        lab=lab,
        actor=owner,
        name="Private",
        storage_node=box,
        slot_row=1,
        slot_column=2,
        visibility="private",
    )
    template = LabelTemplate.objects.get(lab=lab, built_in_key="cryo_tube_sheet")

    response = client_for(researcher).post(
        "/api/labels/print/", {"template": template.pk, "item_ids": [visible.pk, private.pk]}, format="json"
    )
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF")

    only_private = client_for(researcher).post(
        "/api/labels/print/", {"template": template.pk, "item_ids": [private.pk]}, format="json"
    )
    assert only_private.status_code == 400


def test_skipping_used_labels_on_a_sheet(lab):
    template = LabelTemplate.objects.get(lab=lab, built_in_key="cryo_tube_sheet")
    first_position = label_positions(template, 1, skip_first=6)[0]
    assert first_position.page_number == 0
    assert first_position.top_mm == float(
        template.margin_top_mm + template.label_height_mm + template.gap_vertical_mm
    )


def test_whole_box_and_box_labels(lab, owner, freezer_with_box, client_for):
    box = freezer_with_box[2]
    create_item(lab=lab, actor=owner, name="Tube", storage_node=box, slot_row=1, slot_column=1)
    template = LabelTemplate.objects.get(lab=lab, built_in_key="box_label")
    response = client_for(owner).post(
        "/api/labels/print/",
        {"template": template.pk, "whole_box": box.pk, "storage_node_ids": [box.pk], "copies": 2},
        format="json",
    )
    assert response.status_code == 200
