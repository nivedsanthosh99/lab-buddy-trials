"""Who can see and change which items. A bug here leaks data, so these
tests cover each rule in PERMISSIONS.md."""

from apps.history.models import Event
from apps.items.services.creation import create_item
from apps.storage.tree_changes import change_visibility, create_storage_node
from conftest import give_role


def add_item(lab, owner, box, name="pUC19", **fields):
    return create_item(lab=lab, actor=owner, name=name, storage_node=box, slot_row=1, slot_column=1, **fields)


def item_names(client):
    return [item["name"] for item in client.get("/api/items/").json()["results"]]


def test_viewer_can_see_but_not_add_or_dispose(lab, owner, freezer_with_box, make_person, client_for):
    _, _, box = freezer_with_box
    item = add_item(lab, owner, box)
    viewer = client_for(make_person("Vic Viewer", "viewer"))

    assert item_names(viewer) == ["pUC19"]
    assert (
        viewer.post(
            "/api/items/new/",
            {"name": "New", "storage_node": box.pk, "slot_row": 2, "slot_column": 2},
            format="json",
        ).status_code
        == 403
    )
    assert viewer.post(f"/api/items/{item.pk}/dispose/", {}, format="json").status_code == 403


def test_person_with_no_role_sees_nothing(lab, owner, freezer_with_box, make_person, client_for):
    _, _, box = freezer_with_box
    item = add_item(lab, owner, box)
    nobody = client_for(make_person("Nadia Nobody"))
    assert item_names(nobody) == []
    assert nobody.get(f"/api/items/{item.pk}/").status_code == 404


def test_role_on_one_box_covers_only_that_box(lab, owner, freezer_with_box, make_person, client_for):
    freezer, rack, box = freezer_with_box
    other_box = create_storage_node(
        lab=lab, actor=owner, parent=rack, name="Box 2", kind="box", rows=9, columns=9
    )
    add_item(lab, owner, box, name="In my box")
    add_item(lab, owner, other_box, name="In another box")

    researcher = make_person("Rae Researcher", "researcher", scope_node=box)
    client = client_for(researcher)
    assert item_names(client) == ["In my box"]
    allowed = client.post(
        "/api/items/new/",
        {"name": "Mine", "storage_node": box.pk, "slot_row": 3, "slot_column": 3},
        format="json",
    )
    assert allowed.status_code == 201
    refused = client.post(
        "/api/items/new/",
        {"name": "Not here", "storage_node": other_box.pk, "slot_row": 3, "slot_column": 3},
        format="json",
    )
    assert refused.status_code == 400  # The other box is unknown to them.


def test_role_given_to_a_group_reaches_members_of_its_subgroups(
    lab, owner, freezer_with_box, make_group, make_person, client_for
):
    _, _, box = freezer_with_box
    add_item(lab, owner, box)
    cancer_project = make_group("Cancer project")
    organoid_team = make_group("Organoid team", parent=cancer_project)
    give_role(lab, cancer_project, "viewer", scope_node=box, group=True)
    team_member = make_person("Tom Team", groups=[organoid_team])
    assert item_names(client_for(team_member)) == ["pUC19"]


def test_private_item_is_hidden_from_others_but_not_its_owner(
    lab, owner, freezer_with_box, make_person, client_for
):
    _, _, box = freezer_with_box
    researcher = make_person("Rae Researcher", "researcher")
    colleague = make_person("Cal Colleague", "researcher")
    secret = add_item(lab, researcher, box, name="Secret construct", visibility="private")

    assert item_names(client_for(researcher)) == ["Secret construct"]
    assert item_names(client_for(colleague)) == []
    assert client_for(colleague).get(f"/api/items/{secret.pk}/").status_code == 404


def test_group_visibility_shows_items_to_that_group_only(
    lab, owner, freezer_with_box, make_group, make_person, client_for
):
    _, _, box = freezer_with_box
    team = make_group("Team")
    change_visibility(node=box, visibility="groups", visible_groups=[team], actor=owner)
    add_item(lab, owner, box)

    insider = make_person("Ida Insider", "viewer", groups=[team])
    outsider = make_person("Otto Outsider", "viewer")
    assert item_names(client_for(insider)) == ["pUC19"]
    assert item_names(client_for(outsider)) == []


def test_admin_can_open_private_items_and_it_is_logged(lab, owner, freezer_with_box, make_person, client_for):
    _, _, box = freezer_with_box
    researcher = make_person("Rae Researcher", "researcher")
    secret = add_item(lab, researcher, box, name="Secret", visibility="private")
    assert client_for(owner).get(f"/api/items/{secret.pk}/").status_code == 200
    assert Event.objects.filter(kind="access.private_item_opened", item=secret, actor=owner).exists()


def test_trainee_cannot_edit_someone_elses_item(lab, owner, freezer_with_box, make_person, client_for):
    _, _, box = freezer_with_box
    item = add_item(lab, owner, box)
    trainee = client_for(make_person("Tia Trainee", "trainee"))
    assert trainee.patch(f"/api/items/{item.pk}/", {"name": "Renamed"}, format="json").status_code == 403


def test_moving_an_item_into_a_private_box_makes_it_private(
    lab, owner, freezer_with_box, make_person, client_for
):
    _, rack, box = freezer_with_box
    item = add_item(lab, owner, box)
    private_box = create_storage_node(
        lab=lab,
        actor=owner,
        parent=rack,
        name="Private box",
        kind="box",
        rows=9,
        columns=9,
        visibility="private",
    )
    client_for(owner).post(
        f"/api/items/{item.pk}/move/",
        {"storage_node": private_box.pk, "slot_row": 1, "slot_column": 1},
        format="json",
    )
    item.refresh_from_db()
    assert item.visibility == "private"


def test_storage_tree_shows_private_box_only_as_a_placeholder(
    lab, owner, freezer_with_box, make_person, client_for
):
    _, rack, _ = freezer_with_box
    private_box = create_storage_node(
        lab=lab,
        actor=owner,
        parent=rack,
        name="Top secret box",
        kind="box",
        rows=9,
        columns=9,
        visibility="private",
    )
    add_item(lab, owner, private_box)
    tree = client_for(make_person("Vic Viewer", "viewer")).get("/api/storage/tree/").json()
    placeholder = next(node for node in tree if node["id"] == private_box.pk)
    assert placeholder["access"] == "private_placeholder"
    assert placeholder["name"] == "Private box"
    assert placeholder["item_count"] == 1
    assert "Top secret" not in str(tree)


def test_box_contents_show_hidden_slots_without_details(
    lab, owner, freezer_with_box, make_person, client_for
):
    _, _, box = freezer_with_box
    researcher = make_person("Rae Researcher", "researcher")
    add_item(lab, researcher, box, name="Hidden", visibility="private")
    contents = (
        client_for(make_person("Vic Viewer", "viewer")).get(f"/api/storage/nodes/{box.pk}/contents/").json()
    )
    assert contents["items"] == []
    assert contents["hidden_slots"] == [{"slot_row": 1, "slot_column": 1}]
    assert "Hidden" not in str(contents)
