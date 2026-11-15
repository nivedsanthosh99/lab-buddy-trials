from datetime import timedelta

from django.utils import timezone

from apps.items.models import ItemType
from apps.items.services.creation import create_item


def names(response):
    return [item["name"] for item in response.json()["results"]]


def test_sorting_by_allowed_columns_only(lab, owner, freezer_with_box, client_for):
    box = freezer_with_box[2]
    create_item(lab=lab, actor=owner, name="Beta", storage_node=box, slot_row=1, slot_column=2)
    create_item(lab=lab, actor=owner, name="Alpha", storage_node=box, slot_row=2, slot_column=1)
    client = client_for(owner)
    assert names(client.get("/api/items/?sort=name")) == ["Alpha", "Beta"]
    assert names(client.get("/api/items/?sort=-name")) == ["Beta", "Alpha"]
    assert names(client.get("/api/items/?sort=location")) == ["Beta", "Alpha"]
    assert names(client.get("/api/items/?sort=password")) == ["Alpha", "Beta"]  # Unknown column: name order.


def test_facet_counts_follow_the_other_filters(lab, owner, freezer_with_box, client_for):
    box = freezer_with_box[2]
    plasmid = ItemType.objects.get(lab=lab, preset_key="plasmid")
    create_item(
        lab=lab, actor=owner, name="pUC19", storage_node=box, slot_row=1, slot_column=1, item_type=plasmid
    )
    create_item(
        lab=lab, actor=owner, name="pET28", storage_node=box, slot_row=1, slot_column=2, item_type=plasmid
    )
    create_item(lab=lab, actor=owner, name="Tris", storage_node=box, slot_row=1, slot_column=3)
    response = client_for(owner).get(f"/api/items/?facets=true&item_type={plasmid.pk}").json()
    assert response["count"] == 2
    type_counts = {facet["name"]: facet["count"] for facet in response["facets"]["item_type"]}
    assert type_counts == {"Plasmid": 2, "No type": 1}  # Type counts ignore the type filter itself.
    status_counts = {facet["value"]: facet["count"] for facet in response["facets"]["status"]}
    assert status_counts["in_storage"] == 2


def test_list_shows_type_code_and_expiry_state(lab, owner, freezer_with_box, client_for):
    box = freezer_with_box[2]
    plasmid = ItemType.objects.get(lab=lab, preset_key="plasmid")
    today = timezone.localdate()
    create_item(
        lab=lab,
        actor=owner,
        name="Expired",
        storage_node=box,
        slot_row=1,
        slot_column=1,
        item_type=plasmid,
        expiry_date=today - timedelta(days=1),
    )
    create_item(
        lab=lab,
        actor=owner,
        name="Expiring",
        storage_node=box,
        slot_row=1,
        slot_column=2,
        expiry_date=today + timedelta(days=5),
    )
    create_item(
        lab=lab,
        actor=owner,
        name="Fine",
        storage_node=box,
        slot_row=1,
        slot_column=3,
        expiry_date=today + timedelta(days=300),
    )
    results = {item["name"]: item for item in client_for(owner).get("/api/items/").json()["results"]}
    assert results["Expired"]["item_type_preset"] == "plasmid"
    assert [results[name]["expiry_state"] for name in ["Expired", "Expiring", "Fine"]] == [
        "expired",
        "expiring",
        None,
    ]


def test_qr_code_needs_access_to_the_item(lab, owner, freezer_with_box, make_person, client_for):
    box = freezer_with_box[2]
    item = create_item(
        lab=lab,
        actor=owner,
        name="Private",
        storage_node=box,
        slot_row=1,
        slot_column=1,
        visibility="private",
    )
    response = client_for(owner).get(f"/api/qr/items/{item.pk}.svg")
    assert response.status_code == 200
    assert response["Content-Type"] == "image/svg+xml"
    assert b"<svg" in response.content
    assert (
        client_for(make_person("Vic Viewer", "viewer")).get(f"/api/qr/items/{item.pk}.svg").status_code == 404
    )


def test_needs_attention_flags_filter_search(lab, owner, freezer_with_box, client_for):
    box = freezer_with_box[2]
    create_item(
        lab=lab,
        actor=owner,
        name="Low",
        storage_node=box,
        slot_row=1,
        slot_column=1,
        quantity=1,
        low_stock_threshold=5,
    )
    create_item(
        lab=lab,
        actor=owner,
        name="Soon",
        storage_node=box,
        slot_row=1,
        slot_column=2,
        expiry_date=timezone.localdate() + timedelta(days=2),
    )
    create_item(lab=lab, actor=owner, name="Fine", storage_node=box, slot_row=1, slot_column=3)
    client = client_for(owner)
    assert names(client.get("/api/items/?flag=low_stock")) == ["Low"]
    assert names(client.get("/api/items/?flag=expiring")) == ["Soon"]
