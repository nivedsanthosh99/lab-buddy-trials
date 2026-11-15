from apps.items.services.creation import create_item
from apps.labels.built_in_templates import (
    BUILT_IN_LABEL_TEMPLATES,
    EARLIER_DESIGNS,
    create_built_in_label_templates,
)
from apps.labels.codes import qr_modules
from apps.labels.models import LabelQueueEntry, LabelTemplate
from apps.scanning.resolving import extract_code


def queue(client):
    return client.get("/api/labels/queue/").json()


def test_queue_adds_once_keeps_order_and_prints_together(lab, owner, freezer_with_box, client_for):
    _, _, box = freezer_with_box
    create_item(lab=lab, actor=owner, name="First", storage_node=box, slot_row=1, slot_column=1)
    second = create_item(lab=lab, actor=owner, name="Second", storage_node=box, slot_row=1, slot_column=2)
    client = client_for(owner)

    client.post("/api/labels/queue/", {"item_ids": [second.pk]}, format="json")
    added = client.post("/api/labels/queue/", {"whole_box": box.pk, "storage_node_ids": [box.pk]}, format="json").json()
    assert [entry["name"] for entry in added["entries"]] == ["Second", "First", "Box 1"]
    assert len(added["added_entry_ids"]) == 2  # "Second" was already queued.

    template = LabelTemplate.objects.filter(lab=lab).first()
    printed = client.post("/api/labels/print/", {"template": template.pk, "from_queue": True}, format="json")
    assert printed.status_code == 200
    assert printed["Content-Type"] == "application/pdf"

    client.post("/api/labels/queue/remove/", {"entry_ids": added["added_entry_ids"]}, format="json")
    assert [entry["name"] for entry in queue(client)["entries"]] == ["Second"]
    client.post("/api/labels/queue/clear/", {}, format="json")
    assert queue(client)["count"] == 0


def test_queues_are_personal_and_hide_what_you_cannot_see(lab, owner, freezer_with_box, make_person, client_for):
    _, _, box = freezer_with_box
    secret = create_item(lab=lab, actor=owner, name="Secret", storage_node=box, slot_row=1, slot_column=1)
    secret.visibility = "private"
    secret.save()
    researcher = make_person("Rae Researcher", "researcher")
    client_for(owner).post("/api/labels/queue/", {"item_ids": [secret.pk]}, format="json")

    researcher_client = client_for(researcher)
    researcher_client.post("/api/labels/queue/", {"item_ids": [secret.pk]}, format="json")
    assert queue(researcher_client)["count"] == 0
    assert LabelQueueEntry.objects.filter(user=owner).count() == 1


def test_small_qr_codes_have_fewer_squares():
    link = "HTTPS://LABFETCH.EXAMPLE.ORG/Q/K7QM2XRP"
    assert len(qr_modules(link, side_mm=8)) < len(qr_modules(link.lower(), side_mm=30))
    assert len(qr_modules("K7QM2XRP", side_mm=7)) == 23  # Version 1 plus a one-square quiet zone.


def test_capital_links_from_labels_are_understood():
    assert extract_code("HTTPS://LAB.EXAMPLE.ORG/Q/K7QM2XRP") == "K7QM2XRP"
    assert extract_code("https://lab.example.org/q/k7qm2xrp") == "k7qm2xrp"


def test_built_in_templates_need_no_barcode_reader_and_unedited_ones_are_updated(lab):
    for template in BUILT_IN_LABEL_TEMPLATES.values():
        assert "barcode" not in {element["kind"] for element in template["elements"]}

    cap = LabelTemplate.objects.get(lab=lab, built_in_key="cryo_cap")
    assert cap.elements[0]["kind"] == "datamatrix"

    # A cap moved to QR by the earlier upgrade, never edited since: moves on.
    cap.elements = EARLIER_DESIGNS["cryo_cap"][0]
    cap.version = 2
    cap.save()
    create_built_in_label_templates(lab)
    cap.refresh_from_db()
    assert (cap.elements[0]["kind"], cap.version) == ("datamatrix", 3)

    # Someone saved their own design: left alone.
    cap.elements = [{**cap.elements[0], "kind": "qr", "x": 10}]
    cap.version = 4
    cap.save()
    create_built_in_label_templates(lab)
    cap.refresh_from_db()
    assert cap.elements[0]["kind"] == "qr"


def test_code_squares_are_whole_printer_dots():
    from apps.labels.codes import datamatrix_modules, snapped_square_mm

    squares = len(datamatrix_modules("K7QM2XRP"))
    assert squares == 16  # 14×14 symbol plus its one-square quiet zone.
    square_mm, dots = snapped_square_mm(7.4, squares, 300)
    assert dots == 5
    assert abs(square_mm - 5 * 25.4 / 300) < 1e-9
    assert snapped_square_mm(7.4, squares, 203)[1] == 3
    assert snapped_square_mm(1, 40, 203)[1] == 0  # Smaller than a dot: can't print.
