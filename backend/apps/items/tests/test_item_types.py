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
