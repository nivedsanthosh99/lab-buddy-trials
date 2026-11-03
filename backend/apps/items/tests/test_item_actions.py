import pytest

from apps.items.models import Item
from apps.items.services.creation import create_item


@pytest.fixture
def box(freezer_with_box):
    return freezer_with_box[2]


@pytest.fixture
def owner_client(owner, client_for):
    return client_for(owner)


def add(client, box, name, row=1, column=1, **fields):
    return client.post(
        "/api/items/new/",
        {"name": name, "storage_node": box.pk, "slot_row": row, "slot_column": column, **fields},
        format="json",
    )


def act(client, item_id, action, **data):
    return client.post(f"/api/items/{item_id}/{action}/", data, format="json")


def test_only_the_name_is_required(owner_client):
    response = owner_client.post("/api/items/new/", {"name": "Lonely tube"}, format="json")
    assert response.status_code == 201
    assert response.json()["owner_name"] == "Olive Owner"
    assert len(response.json()["short_id"]) == 8


def test_a_slot_holds_one_item(owner_client, box):
    assert add(owner_client, box, "First").status_code == 201
    second = add(owner_client, box, "Second")
    assert second.status_code == 409
    assert second.json()["error"]["message"] == "Slot A1 is already used."


def test_slot_outside_the_box_is_refused(owner_client, box):
    assert add(owner_client, box, "Off the edge", row=10, column=1).status_code == 400


def test_take_out_keeps_slot_and_used_up_frees_it(owner_client, box):
    item_id = add(owner_client, box, "Tube").json()["id"]
    assert act(owner_client, item_id, "take-out").json()["status"] == "taken_out"
    assert add(owner_client, box, "Intruder").status_code == 409
    assert act(owner_client, item_id, "put-back").json()["status"] == "in_storage"
    assert act(owner_client, item_id, "used-up").json()["status"] == "used_up"
    assert add(owner_client, box, "Newcomer").status_code == 201


def test_move_and_undo(owner_client, box):
    item_id = add(owner_client, box, "Mover").json()["id"]
    moved = act(owner_client, item_id, "move", storage_node=box.pk, slot_row=5, slot_column=5)
    assert moved.json()["location"]["slot_name"] == "E5"
    undone = act(owner_client, item_id, "undo")
    assert undone.json()["location"]["slot_name"] == "A1"
    assert act(owner_client, item_id, "undo").status_code == 400  # Undo itself isn't undoable.


def test_use_some_until_used_up(owner_client, box):
    item_id = add(owner_client, box, "Buffer", quantity="10", quantity_unit="mL").json()["id"]
    assert act(owner_client, item_id, "use-some", amount="4").json()["quantity"] == "6.000"
    assert act(owner_client, item_id, "use-some", amount="6").json()["status"] == "used_up"


def test_trash_and_restore(owner_client, box):
    item_id = add(owner_client, box, "Oops").json()["id"]
    act(owner_client, item_id, "trash")
    assert owner_client.get(f"/api/items/{item_id}/").json()["deleted_at"] is not None
    assert [item["id"] for item in owner_client.get("/api/items/trash/").json()["results"]] == [item_id]
    assert owner_client.get("/api/items/").json()["count"] == 0
    assert act(owner_client, item_id, "restore").json()["deleted_at"] is None


def test_aliquots_link_back_to_the_original(owner_client, box):
    source_id = add(owner_client, box, "Antibody stock").json()["id"]
    response = owner_client.post(
        f"/api/items/{source_id}/aliquot/",
        {"how_many": 3, "storage_node": box.pk, "start_row": 2},
        format="json",
    )
    assert response.status_code == 201
    relatives = owner_client.get(f"/api/items/{source_id}/relatives/").json()
    assert sorted(item["name"] for item in relatives["made_into"]) == [
        "Antibody stock #1",
        "Antibody stock #2",
        "Antibody stock #3",
    ]
    assert {item["location"]["slot_name"] for item in relatives["made_into"]} == {"B1", "B2", "B3"}


def test_paste_a_column_fills_free_slots_in_order(owner_client, box):
    add(owner_client, box, "Already here", row=1, column=2)
    response = owner_client.post(
        "/api/items/fill-box/", {"storage_node": box.pk, "names": ["One", "Two", "", "Three"]}, format="json"
    )
    assert response.status_code == 201
    slots = {
        item.name: (item.slot_row, item.slot_column)
        for item in Item.objects.filter(pk__in=response.json()["created_ids"])
    }
    assert slots == {"One": (1, 1), "Two": (1, 3), "Three": (1, 4)}


def test_search_ignores_case_spaces_and_hyphens_and_suggests(owner, lab, box, owner_client):
    create_item(
        lab=lab,
        actor=owner,
        name="Tris-HCl 1M",
        storage_node=box,
        slot_row=1,
        slot_column=1,
        aliases=["Tris buffer"],
    )
    assert owner_client.get("/api/items/?q=tris hcl").json()["count"] == 1
    assert owner_client.get("/api/items/?q=TRIS_buffer").json()["count"] == 1
    no_match = owner_client.get("/api/items/?q=Tris-HCL 1N").json()
    assert no_match["count"] == 0
    assert no_match["suggestions"] == ["Tris-HCl 1M"]


def test_search_results_show_where_the_item_is(owner_client, box):
    add(owner_client, box, "Located")
    result = owner_client.get("/api/items/?q=located").json()["results"][0]
    assert result["location"]["breadcrumb"] == ["Freezer 1", "Rack A", "Box 1"]


def test_custom_link_fields_only_accept_web_links(owner_client, box, lab, client_for):
    from apps.items.models import FieldDefinition, ItemType

    item_type = ItemType.objects.get(lab=lab, preset_key="plasmid")
    FieldDefinition.objects.create(item_type=item_type, key="map", label="Map", kind="link")
    evil = add(
        owner_client, box, "Plasmid", item_type=item_type.pk, field_values={"map": "javascript:alert(1)"}
    )
    assert evil.status_code == 400
    fine = add(
        owner_client,
        box,
        "Plasmid",
        item_type=item_type.pk,
        field_values={"map": "https://example.org/map", "unknown": "dropped"},
    )
    assert fine.json()["field_values"] == {"map": "https://example.org/map"}


def test_history_is_recorded_for_every_action(owner_client, box):
    item_id = add(owner_client, box, "Tracked").json()["id"]
    act(owner_client, item_id, "take-out")
    act(owner_client, item_id, "put-back")
    kinds = [event["kind"] for event in owner_client.get(f"/api/items/{item_id}/history/").json()]
    assert kinds == ["item.put_back", "item.taken_out", "item.created"]
