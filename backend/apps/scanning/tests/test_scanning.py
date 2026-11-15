from apps.items.services.creation import create_item
from apps.storage.tree_changes import create_storage_node


def resolve(client, code):
    return client.get("/api/scan/resolve/", {"code": code}).json()


def test_scanning_finds_items_boxes_and_external_barcodes(lab, owner, freezer_with_box, client_for):
    box = freezer_with_box[2]
    item = create_item(
        lab=lab,
        actor=owner,
        name="Tube",
        storage_node=box,
        slot_row=1,
        slot_column=1,
        external_barcode="FX123456",
    )
    client = client_for(owner)
    assert resolve(client, item.short_id) == {"kind": "item", "id": item.pk, "owning_group_name": None}
    assert resolve(client, f"https://lab.example/q/{item.short_id}")["id"] == item.pk
    assert resolve(client, "FX123456")["id"] == item.pk
    assert resolve(client, box.short_id)["kind"] == "storage_node"
    assert resolve(client, "nothing-like-this")["kind"] == "unknown"


def test_scanning_something_private_says_who_to_ask_and_nothing_else(
    lab, owner, freezer_with_box, make_group, make_person, client_for
):
    _, rack, _ = freezer_with_box
    organoid_team = make_group("Organoid team")
    private_box = create_storage_node(
        lab=lab,
        actor=owner,
        parent=rack,
        name="Organoids",
        kind="box",
        rows=9,
        columns=9,
        visibility="private",
        owner_group=organoid_team,
    )
    item = create_item(
        lab=lab, actor=owner, name="Secret organoid", storage_node=private_box, slot_row=1, slot_column=1
    )
    viewer = client_for(make_person("Vic Viewer", "viewer"))
    assert resolve(viewer, item.short_id) == {
        "kind": "no_access",
        "id": None,
        "owning_group_name": "Organoid team",
    }


def test_pending_scans_are_private_to_the_scanner(lab, owner, make_person, client_for):
    researcher = client_for(make_person("Rae Researcher", "researcher"))
    colleague = client_for(make_person("Cal Colleague", "researcher"))
    researcher.post("/api/pending-scans/", {"scanned_text": "ABC-999"}, format="json")
    assert researcher.get("/api/pending-scans/").json()["count"] == 1
    assert colleague.get("/api/pending-scans/").json()["count"] == 0
    assert client_for(owner).get("/api/pending-scans/").json()["count"] == 1


def test_public_link_shows_only_chosen_fields_and_can_be_revoked(lab, owner, freezer_with_box, client_for):
    box = freezer_with_box[2]
    item = create_item(
        lab=lab,
        actor=owner,
        name="Shared antibody",
        storage_node=box,
        slot_row=1,
        slot_column=1,
        notes="secret notes",
    )
    client = client_for(owner)
    link = client.post(
        f"/api/items/{item.pk}/public-links/", {"shown_fields": ["name"]}, format="json"
    ).json()

    from rest_framework.test import APIClient

    anonymous = APIClient()
    assert anonymous.get(f"/api/public/{link['token']}/").json() == {"name": "Shared antibody"}
    client.post(f"/api/items/{item.pk}/public-links/{link['id']}/revoke/", {}, format="json")
    assert anonymous.get(f"/api/public/{link['token']}/").status_code == 404
    assert anonymous.get(f"/api/items/{item.pk}/").status_code == 403
