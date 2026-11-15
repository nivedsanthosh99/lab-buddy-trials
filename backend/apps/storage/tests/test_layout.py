from apps.items.models import Item
from apps.items.services.creation import create_item
from apps.storage.copying import next_copy_name
from apps.storage.models import StorageNode
from apps.storage.tree_changes import create_storage_node


def make_freezer_with_shelves(lab, owner, shelf_count=3):
    freezer = create_storage_node(lab=lab, actor=owner, name="Freezer 1", kind="freezer")
    shelves = [
        create_storage_node(lab=lab, actor=owner, parent=freezer, name=f"Shelf {number}", kind="shelf", sort_order=number)
        for number in range(1, shelf_count + 1)
    ]
    return freezer, shelves


def cells_in(client, parent):
    tree = client.get("/api/storage/tree/").json()
    return {node["name"]: (node["layout_row"], node["layout_column"]) for node in tree if node["parent"] == parent.pk}


def test_shelves_stack_and_racks_stand_side_by_side_by_default(lab, owner, client_for):
    freezer, shelves = make_freezer_with_shelves(lab, owner)
    for number in (1, 2):
        create_storage_node(lab=lab, actor=owner, parent=shelves[0], name=f"Rack {number}", kind="rack", sort_order=number)
    client = client_for(owner)

    assert cells_in(client, freezer) == {"Shelf 1": (1, 1), "Shelf 2": (2, 1), "Shelf 3": (3, 1)}
    assert cells_in(client, shelves[0]) == {"Rack 1": (1, 1), "Rack 2": (1, 2)}


def test_arranging_side_by_side_and_moving_one(lab, owner, client_for):
    freezer, shelves = make_freezer_with_shelves(lab, owner)
    client = client_for(owner)

    assert client.post(f"/api/storage/nodes/{freezer.pk}/arrange/", {"direction": "horizontal"}, format="json").status_code == 204
    assert cells_in(client, freezer) == {"Shelf 1": (1, 1), "Shelf 2": (1, 2), "Shelf 3": (1, 3)}

    moved = client.post(
        f"/api/storage/nodes/{freezer.pk}/rearrange/", {"cells": [{"id": shelves[2].pk, "row": 2, "column": 1}]}, format="json"
    )
    assert moved.status_code == 204
    assert cells_in(client, freezer)["Shelf 3"] == (2, 1)

    overlap = client.post(
        f"/api/storage/nodes/{freezer.pk}/rearrange/", {"cells": [{"id": shelves[2].pk, "row": 1, "column": 1}]}, format="json"
    )
    assert overlap.status_code == 400


def test_copy_beside_makes_an_empty_identical_copy_and_makes_room(lab, owner, client_for):
    freezer, shelves = make_freezer_with_shelves(lab, owner)
    rack = create_storage_node(lab=lab, actor=owner, parent=shelves[0], name="Rack A", kind="rack")
    box = create_storage_node(lab=lab, actor=owner, parent=rack, name="Box 1", kind="box", rows=9, columns=9)
    create_item(lab=lab, actor=owner, name="pUC19", storage_node=box, slot_row=1, slot_column=1)
    client = client_for(owner)

    response = client.post(f"/api/storage/nodes/{shelves[0].pk}/copy-beside/", {"side": "below"}, format="json")

    assert response.status_code == 201
    copy = StorageNode.objects.get(pk=response.json()["id"])
    assert copy.name == "Shelf 4"
    copied_box = StorageNode.objects.get(path__startswith=copy.path, kind="box")
    assert (copied_box.rows, copied_box.columns, copied_box.name) == (9, 9, "Box 1")
    assert not Item.objects.filter(storage_node=copied_box).exists()
    # The copy sits right under Shelf 1; the shelves below moved down one.
    assert cells_in(client, freezer) == {"Shelf 1": (1, 1), "Shelf 4": (2, 1), "Shelf 2": (3, 1), "Shelf 3": (4, 1)}


def test_copy_to_the_left_takes_the_place_and_pushes_the_row_along(lab, owner, client_for):
    _, shelves = make_freezer_with_shelves(lab, owner, shelf_count=1)
    racks = [create_storage_node(lab=lab, actor=owner, parent=shelves[0], name=f"Rack {n}", kind="rack", sort_order=n) for n in (1, 2)]
    client = client_for(owner)

    client.post(f"/api/storage/nodes/{racks[0].pk}/copy-beside/", {"side": "left"}, format="json")

    assert cells_in(client, shelves[0]) == {"Rack 3": (1, 1), "Rack 1": (1, 2), "Rack 2": (1, 3)}


def test_copying_and_arranging_need_permission(lab, owner, make_person, client_for):
    freezer, shelves = make_freezer_with_shelves(lab, owner)
    viewer_client = client_for(make_person("Vic Viewer", "viewer"))

    assert viewer_client.post(f"/api/storage/nodes/{shelves[0].pk}/copy-beside/", {"side": "below"}, format="json").status_code == 403
    assert viewer_client.post(f"/api/storage/nodes/{freezer.pk}/arrange/", {"direction": "horizontal"}, format="json").status_code == 403
    assert StorageNode.objects.filter(kind="shelf").count() == 3


def test_copy_names_count_on_from_the_neighbours():
    assert next_copy_name("Shelf 2", {"Shelf 1", "Shelf 2", "Shelf 3"}) == "Shelf 4"
    assert next_copy_name("Box 07", {"Box 07", "Box 08"}) == "Box 09"
    assert next_copy_name("Top", {"Top", "Top 2"}) == "Top 3"


def test_arranging_an_empty_location_needs_permission(lab, owner, make_person, client_for):
    empty_freezer = create_storage_node(lab=lab, actor=owner, name="Empty", kind="freezer")
    viewer_client = client_for(make_person("Vic Viewer", "viewer"))
    response = viewer_client.post(f"/api/storage/nodes/{empty_freezer.pk}/arrange/", {"direction": "horizontal"}, format="json")
    assert response.status_code == 403
    empty_freezer.refresh_from_db()
    assert empty_freezer.child_layout == ""
