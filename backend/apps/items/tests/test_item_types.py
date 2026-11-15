import pytest

from apps.items.models import ItemType


@pytest.mark.parametrize("role_key", ["technician", "group_lead"])
def test_technicians_and_group_leads_manage_item_types(make_person, client_for, role_key):
    client = client_for(make_person("Tess Technician", role_key))

    created = client.post("/api/item-types/", {"name": "Bacterial strain"}, format="json")
    assert created.status_code == 201
    type_id = created.json()["id"]
    field = client.post(
        f"/api/item-types/{type_id}/fields/", {"key": "strain", "label": "Strain", "kind": "text"}, format="json"
    )
    assert field.status_code == 201


@pytest.mark.parametrize("role_key", ["researcher", "trainee", "viewer"])
def test_others_can_see_item_types_but_not_change_them(make_person, client_for, role_key):
    client = client_for(make_person("Rae Researcher", role_key))

    assert client.get("/api/item-types/").status_code == 200
    assert client.post("/api/item-types/", {"name": "Bacterial strain"}, format="json").status_code == 403
    assert not ItemType.objects.filter(name="Bacterial strain").exists()


def make_cell_line_with_passage(lab, owner):
    from apps.items.models import FieldDefinition
    from apps.items.services.creation import create_item

    cell_line = ItemType.objects.create(lab=lab, name="Test cell line")
    passage = FieldDefinition.objects.create(item_type=cell_line, key="passage", label="Passage", kind="choice", choices=["P1", "P2"])
    create_item(lab=lab, actor=owner, name="HeLa", item_type=cell_line, field_values={"passage": "P2"})
    create_item(lab=lab, actor=owner, name="HEK", item_type=cell_line)
    return cell_line, passage


def test_item_types_show_how_much_they_are_used(lab, owner, client_for):
    cell_line, _ = make_cell_line_with_passage(lab, owner)
    listed = {entry["name"]: entry for entry in client_for(owner).get("/api/item-types/").json()}
    assert listed["Test cell line"]["item_count"] == 2
    assert listed["Test cell line"]["field_definitions"][0]["items_with_value"] == 1


def test_removing_a_used_field_needs_its_name_typed(lab, owner, client_for):
    cell_line, passage = make_cell_line_with_passage(lab, owner)
    client = client_for(owner)
    address = f"/api/item-types/{cell_line.pk}/fields/{passage.pk}/"

    refused = client.delete(address)
    assert refused.status_code == 400
    assert refused.json()["error"]["code"] == "confirmation_needed"
    assert client.delete(f"{address}?confirm=passage").status_code == 400  # Must match exactly.
    assert client.delete(f"{address}?confirm=Passage").status_code == 204


def test_a_used_field_keeps_its_kind_and_its_used_choices(lab, owner, client_for):
    cell_line, passage = make_cell_line_with_passage(lab, owner)
    client = client_for(owner)
    address = f"/api/item-types/{cell_line.pk}/fields/{passage.pk}/"

    assert client.patch(address, {"kind": "number"}, format="json").json()["error"]["code"] == "field_kind_in_use"
    assert client.patch(address, {"choices": ["P1"]}, format="json").json()["error"]["code"] == "choice_in_use"
    assert client.patch(address, {"choices": ["P2", "P3"]}, format="json").status_code == 200


def test_usage_counts_are_only_for_people_who_manage_item_types(lab, owner, make_person, client_for):
    make_cell_line_with_passage(lab, owner)
    researcher_view = client_for(make_person("Rae Researcher", "researcher")).get("/api/item-types/").json()
    cell_line = next(entry for entry in researcher_view if entry["name"] == "Test cell line")
    assert cell_line["item_count"] is None
    assert cell_line["field_definitions"][0]["items_with_value"] is None
