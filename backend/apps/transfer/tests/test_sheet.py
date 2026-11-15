from apps.items.models import Item
from apps.scanning.models import PendingScan


def row(**values):
    return {"values": values}


def test_sheet_check_saves_nothing_and_points_at_problems(owner, freezer_with_box, client_for):
    client = client_for(owner)
    sheet = {"rows": [row(name="pUC19", location="Box 1", slot="A1"), row(name="", location="Box 1"), row(name="x", quantity="lots")]}

    checked = client.post("/api/items/sheet/check/", sheet, format="json").json()

    assert checked["saved"] is False
    assert [len(result["problems"]) for result in checked["rows"]] == [0, 1, 1]
    assert checked["rows"][0]["place"] == "Box 1 A1"
    assert Item.objects.count() == 0


def test_sheet_saves_nothing_until_every_row_is_fine(owner, freezer_with_box, client_for):
    client = client_for(owner)
    sheet = {"rows": [row(name="pUC19", location="Box 1", slot="A1"), row(name="Bad", location="Box 1", slot="Z9")]}

    response = client.post("/api/items/sheet/save/", sheet, format="json")
    assert response.json()["saved"] is False
    assert Item.objects.count() == 0

    sheet["rows"][1]["values"]["slot"] = "A2"
    response = client.post("/api/items/sheet/save/", sheet, format="json")
    assert response.status_code == 201
    assert len(response.json()["item_ids"]) == 2
    assert Item.objects.get(name="Bad").slot_column == 2


def test_sheet_rows_from_pending_scans_use_the_scan_and_resolve_it(owner, freezer_with_box, client_for):
    _, _, box = freezer_with_box
    scan = PendingScan.objects.create(
        lab=owner.lab, scanned_text="TUBE-0042", scanned_by=owner, storage_node=box, slot_row=2, slot_column=3
    )
    client = client_for(owner)
    sheet = {"rows": [{"values": {"name": "Liver lysate"}, "pending_scan": scan.pk}]}

    response = client.post("/api/items/sheet/save/", sheet, format="json")

    assert response.status_code == 201
    item = Item.objects.get(name="Liver lysate")
    assert (item.external_barcode, item.storage_node, item.slot_row, item.slot_column) == ("TUBE-0042", box, 2, 3)
    scan.refresh_from_db()
    assert scan.resolved_item == item


def test_sheet_needs_add_permission(lab, make_person, freezer_with_box, client_for):
    viewer = make_person("Viewer Person", "viewer")
    response = client_for(viewer).post("/api/items/sheet/save/", {"rows": [row(name="x", location="Box 1")]}, format="json")
    assert response.json()["saved"] is False
    assert Item.objects.count() == 0
