from apps.storage.models import StorageNode
from apps.storage.slots import parse_slot_name, slot_name
from apps.storage.tree_changes import create_storage_node


def test_slot_names_go_both_ways(freezer_with_box):
    box = freezer_with_box[2]
    assert slot_name(box, 2, 3) == "B3"
    assert parse_slot_name(box, "b3") == (2, 3)
    assert parse_slot_name(box, "J1") is None
    assert parse_slot_name(box, "12") == (2, 3)


def test_starter_template_builds_a_freezer(owner, client_for):
    response = client_for(owner).post(
        "/api/storage/templates/", {"template_key": "upright_minus_80", "name": "Big Freezer"}, format="json"
    )
    assert response.status_code == 201
    freezer = StorageNode.objects.get(pk=response.json()["id"])
    assert StorageNode.objects.filter(path__startswith=freezer.path, kind="shelf").count() == 5
    assert StorageNode.objects.filter(path__startswith=freezer.path, kind="rack").count() == 20


def test_moving_a_rack_updates_paths_inside_it(lab, owner, freezer_with_box, client_for):
    freezer, rack, box = freezer_with_box
    other_freezer = create_storage_node(lab=lab, actor=owner, name="Freezer 2", kind="freezer")
    client_for(owner).post(f"/api/storage/nodes/{rack.pk}/move/", {"parent": other_freezer.pk}, format="json")
    box.refresh_from_db()
    assert box.path == f"/{other_freezer.pk}/{rack.pk}/{box.pk}/"
    assert box.depth == 2


def test_a_location_cannot_move_inside_itself(owner, freezer_with_box, client_for):
    freezer, rack, _ = freezer_with_box
    response = client_for(owner).post(
        f"/api/storage/nodes/{freezer.pk}/move/", {"parent": rack.pk}, format="json"
    )
    assert response.status_code == 400


def test_add_boxes_in_bulk_and_reject_format_tricks(owner, freezer_with_box, client_for):
    _, rack, _ = freezer_with_box
    client = client_for(owner)
    created = client.post(
        f"/api/storage/nodes/{rack.pk}/add-boxes/",
        {"count": 3, "box_size": "10x10", "first_number": 2},
        format="json",
    )
    assert [box["name"] for box in created.json()] == ["Box 2", "Box 3", "Box 4"]
    tricky = client.post(
        f"/api/storage/nodes/{rack.pk}/add-boxes/",
        {"count": 1, "name_pattern": "{number.__class__}"},
        format="json",
    )
    assert tricky.status_code == 400


def test_box_map_pdf(owner, freezer_with_box, client_for):
    response = client_for(owner).get(f"/api/storage/nodes/{freezer_with_box[2].pk}/box-map.pdf")
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF")


def test_fill_numbers_add_up_everything_inside(lab, owner, freezer_with_box, client_for):
    from apps.items.services.creation import create_item

    freezer, rack, box = freezer_with_box
    second_box = create_storage_node(
        lab=lab, actor=owner, parent=rack, name="Box 2", kind="box", rows=10, columns=10
    )
    create_item(lab=lab, actor=owner, name="One", storage_node=box, slot_row=1, slot_column=1)
    create_item(lab=lab, actor=owner, name="Two", storage_node=second_box, slot_row=1, slot_column=1)
    create_item(lab=lab, actor=owner, name="Loose on the rack", storage_node=rack)
    tree = {node["name"]: node for node in client_for(owner).get("/api/storage/tree/").json()}
    assert (
        tree["Freezer 1"]["total_items"],
        tree["Freezer 1"]["total_used"],
        tree["Freezer 1"]["total_capacity"],
    ) == (3, 2, 181)
    assert (tree["Rack A"]["total_items"], tree["Rack A"]["total_capacity"]) == (3, 181)
    assert (tree["Box 1"]["total_used"], tree["Box 1"]["total_capacity"]) == (1, 81)
