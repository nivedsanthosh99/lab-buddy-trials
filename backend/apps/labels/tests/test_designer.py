from apps.items.services.creation import create_item
from apps.labels.models import LabelTemplate

TEXT = {"id": "t1", "kind": "text", "text": "Hello", "x": 4, "y": 4, "width": 60, "height": 12}


def test_saving_a_design_bumps_the_version(lab, owner, client_for):
    template = LabelTemplate.objects.get(lab=lab, built_in_key="box_bottle")
    response = client_for(owner).patch(
        f"/api/labels/templates/{template.pk}/", {"elements": [TEXT]}, format="json"
    )
    assert response.status_code == 200
    assert response.json()["version"] == 2
    assert response.json()["elements"][0]["text"] == "Hello"


def test_elements_must_fit_on_the_label_and_be_known_kinds(lab, owner, client_for):
    template = LabelTemplate.objects.get(lab=lab, built_in_key="cryo_cap")
    client = client_for(owner)
    outside = {**TEXT, "x": 30, "width": 60}  # A 9.5 mm cap is about 36 px wide.
    assert (
        client.patch(
            f"/api/labels/templates/{template.pk}/", {"elements": [outside]}, format="json"
        ).status_code
        == 400
    )
    unknown = {**TEXT, "kind": "script"}
    assert (
        client.patch(
            f"/api/labels/templates/{template.pk}/", {"elements": [unknown]}, format="json"
        ).status_code
        == 400
    )
    too_many = [{**TEXT, "id": f"t{number}", "width": 10, "height": 2} for number in range(41)]
    assert (
        client.patch(
            f"/api/labels/templates/{template.pk}/", {"elements": too_many}, format="json"
        ).status_code
        == 400
    )


def test_wrap_labels_need_a_printable_part(lab, owner, client_for):
    template = LabelTemplate.objects.get(lab=lab, built_in_key="cryo_vial_2d")
    response = client_for(owner).patch(
        f"/api/labels/templates/{template.pk}/", {"printable_width_mm": "40"}, format="json"
    )
    assert response.status_code == 400


def test_duplicate_and_delete_rules(lab, owner, client_for):
    client = client_for(owner)
    built_in = LabelTemplate.objects.get(lab=lab, built_in_key="box_bottle")
    copy = client.post(f"/api/labels/templates/{built_in.pk}/duplicate/").json()
    assert copy["name"] == "Box / bottle (copy)"
    assert copy["built_in_key"] == ""
    assert client.delete(f"/api/labels/templates/{built_in.pk}/").status_code == 403
    assert client.delete(f"/api/labels/templates/{copy['id']}/").status_code == 204


def test_last_template_cannot_be_deleted(lab, owner, client_for):
    LabelTemplate.objects.filter(lab=lab).exclude(built_in_key="box_bottle").delete()
    only_one = LabelTemplate.objects.get(lab=lab)
    LabelTemplate.objects.filter(pk=only_one.pk).update(built_in_key="")
    response = client_for(owner).delete(f"/api/labels/templates/{only_one.pk}/")
    assert response.status_code == 400
    assert response.json()["error"]["message"] == "At least one template is required."


def test_editing_templates_needs_permission(lab, make_person, client_for):
    template = LabelTemplate.objects.get(lab=lab, built_in_key="box_bottle")
    researcher = client_for(make_person("Rae Researcher", "researcher"))
    assert (
        researcher.patch(
            f"/api/labels/templates/{template.pk}/", {"name": "Mine now"}, format="json"
        ).status_code
        == 403
    )


def test_code_pictures_and_stock_library(lab, owner, client_for):
    client = client_for(owner)
    for kind in ["qr", "datamatrix", "barcode"]:
        response = client.get("/api/labels/code.svg", {"kind": kind, "value": "K7QM2XRP"})
        assert response.status_code == 200
        assert b"<svg" in response.content
    stocks = client.get("/api/labels/stocks/").json()
    assert {stock["key"] for stock in stocks["stocks"]} >= {"cryovial_wrap", "cryovial_cap", "avery_l7160"}


def test_sample_rows_only_show_visible_items(lab, owner, freezer_with_box, make_person, client_for):
    box = freezer_with_box[2]
    create_item(lab=lab, actor=owner, name="Shared", storage_node=box, slot_row=1, slot_column=1)
    create_item(
        lab=lab, actor=owner, name="Secret", storage_node=box, slot_row=1, slot_column=2, visibility="private"
    )
    rows = client_for(make_person("Rae Researcher", "researcher")).get("/api/labels/sample-rows/").json()
    assert [row["values"]["name"] for row in rows] == ["Shared"]


def test_sample_rows_for_chosen_items_skip_hidden_ones(lab, owner, freezer_with_box, make_person, client_for):
    box = freezer_with_box[2]
    shared = create_item(lab=lab, actor=owner, name="Shared", storage_node=box, slot_row=1, slot_column=1)
    secret = create_item(
        lab=lab, actor=owner, name="Secret", storage_node=box, slot_row=1, slot_column=2, visibility="private"
    )
    researcher = client_for(make_person("Rae Researcher", "researcher"))
    rows = researcher.get("/api/labels/sample-rows/", {"item_ids": f"{secret.pk},{shared.pk}"}).json()
    assert [row["item_id"] for row in rows] == [shared.pk]
    box_rows = researcher.get("/api/labels/sample-rows/", {"box": box.pk}).json()
    assert [row["values"]["slot"] for row in box_rows] == ["A1"]


def test_elements_may_not_overlap(lab, owner, client_for):
    from apps.labels.built_in_templates import BUILT_IN_LABEL_TEMPLATES
    from apps.labels.elements import overlapping_pairs

    for template in BUILT_IN_LABEL_TEMPLATES.values():
        assert overlapping_pairs(template["elements"]) == []

    template = LabelTemplate.objects.filter(lab=lab).first()
    first = {"id": "a", "kind": "text", "text": "One", "x": 4, "y": 4, "width": 40, "height": 12}
    touching = {**first, "id": "b", "text": "Two", "x": 44}
    overlapping = {**first, "id": "c", "text": "Three", "x": 30}
    client = client_for(owner)
    address = f"/api/labels/templates/{template.pk}/"

    assert client.patch(address, {"elements": [first, touching]}, format="json").status_code == 200
    refused = client.patch(address, {"elements": [first, overlapping]}, format="json")
    assert refused.status_code == 400
    assert "overlap" in str(refused.json())


def test_code_size_ignores_sizes_that_are_not_numbers(owner, client_for):
    client = client_for(owner)
    for odd_size in ["nan", "inf", "-inf", "banana"]:
        response = client.get("/api/labels/code-size/", {"kind": "qr", "value": "ABC", "side_mm": odd_size})
        assert response.status_code == 200
