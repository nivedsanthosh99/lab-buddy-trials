from datetime import timedelta

from django.utils import timezone

from apps.items.services.creation import create_item


def test_dashboard_counts_and_storage_strip(lab, owner, freezer_with_box, client_for):
    _, _, box = freezer_with_box
    create_item(
        lab=lab,
        actor=owner,
        name="Low tube",
        storage_node=box,
        slot_row=1,
        slot_column=1,
        quantity=1,
        low_stock_threshold=2,
    )
    create_item(
        lab=lab,
        actor=owner,
        name="Old tube",
        storage_node=box,
        slot_row=1,
        slot_column=2,
        expiry_date=timezone.localdate() + timedelta(days=3),
    )
    summary = client_for(owner).get("/api/dashboard/").json()

    assert summary["stats"]["records"] == 2
    assert summary["stats"]["flagged"] == 2
    assert summary["stats"]["free_positions"] == 79
    freezer_tile = summary["storage_units"][0]
    assert (
        freezer_tile["name"],
        freezer_tile["capacity"],
        freezer_tile["used"],
        freezer_tile["item_count"],
    ) == ("Freezer 1", 81, 2, 2)


def test_recent_activity_leaves_out_items_you_cannot_see(
    lab, owner, freezer_with_box, make_person, client_for
):
    _, _, box = freezer_with_box
    researcher = make_person("Rae Researcher", "researcher")
    create_item(lab=lab, actor=owner, name="Shared tube", storage_node=box, slot_row=1, slot_column=1)
    create_item(
        lab=lab,
        actor=owner,
        name="Secret tube",
        storage_node=box,
        slot_row=1,
        slot_column=2,
        visibility="private",
    )
    activity = client_for(researcher).get("/api/dashboard/").json()["recent_activity"]
    assert [entry["item_name"] for entry in activity] == ["Shared tube"]


def test_free_positions_are_unknown_without_boxes_of_known_size(lab, owner, client_for):
    assert client_for(owner).get("/api/dashboard/").json()["stats"]["free_positions"] is None
