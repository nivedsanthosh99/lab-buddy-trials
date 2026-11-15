from apps.items.services.creation import create_item


def test_phone_scans_appear_on_the_computer_in_order(lab, owner, freezer_with_box, client_for):
    _, _, box = freezer_with_box
    tube = create_item(lab=lab, actor=owner, name="pUC19", storage_node=box, slot_row=1, slot_column=1)
    computer = client_for(owner)
    phone = client_for(owner)

    started = computer.post("/api/live-scans/", {}, format="json").json()["list"]
    found = phone.get("/api/live-scans/").json()["list"]
    assert found["id"] == started["id"]

    phone.post(f"/api/live-scans/{found['id']}/scans/", {"code": f"HTTPS://LAB.EXAMPLE.ORG/Q/{tube.short_id}"}, format="json")
    phone.post(f"/api/live-scans/{found['id']}/scans/", {"code": box.short_id}, format="json")
    phone.post(f"/api/live-scans/{found['id']}/scans/", {"code": "NOT-OURS-123"}, format="json")

    everything = computer.get(f"/api/live-scans/{started['id']}/").json()["scans"]
    assert [scan["kind"] for scan in everything] == ["item", "storage_node", "unknown"]
    assert everything[0]["item"]["name"] == "pUC19"
    assert everything[0]["item"]["place"] == "Box 1 A1"

    newer = computer.get(f"/api/live-scans/{started['id']}/?after={everything[0]['id']}").json()["scans"]
    assert len(newer) == 2


def test_a_new_list_ends_the_old_one_and_ended_lists_refuse_scans(lab, owner, client_for):
    client = client_for(owner)
    first = client.post("/api/live-scans/", {}, format="json").json()["list"]
    client.patch(f"/api/live-scans/{first['id']}/", {"name": "Kept"}, format="json")  # Saved, so it isn't cleared.
    second = client.post("/api/live-scans/", {}, format="json").json()["list"]
    assert client.get("/api/live-scans/").json()["list"]["id"] == second["id"]
    refused = client.post(f"/api/live-scans/{first['id']}/scans/", {"code": "ABC"}, format="json")
    assert refused.status_code == 400


def test_lists_are_private_to_their_owner(lab, owner, make_person, client_for):
    scan_list = client_for(owner).post("/api/live-scans/", {}, format="json").json()["list"]
    someone_else = client_for(make_person("Rae Researcher", "researcher"))
    assert someone_else.get(f"/api/live-scans/{scan_list['id']}/").status_code == 404
    assert someone_else.post(f"/api/live-scans/{scan_list['id']}/scans/", {"code": "X"}, format="json").status_code == 404
    assert someone_else.get("/api/live-scans/").json()["list"] is None


def test_named_lists_are_saved_and_unnamed_ones_are_cleared(lab, owner, client_for):
    client = client_for(owner)
    first = client.post("/api/live-scans/", {}, format="json").json()["list"]
    client.post(f"/api/live-scans/{first['id']}/scans/", {"code": "ABC123"}, format="json")
    saved = client.patch(f"/api/live-scans/{first['id']}/", {"name": "Freezer A audit"}, format="json").json()["list"]
    assert saved["name"] == "Freezer A audit"

    unnamed = client.post("/api/live-scans/", {}, format="json").json()["list"]
    client.post("/api/live-scans/", {}, format="json")  # Ends and clears the unnamed one.

    saved_lists = client.get("/api/live-scans/saved/").json()["lists"]
    assert [entry["name"] for entry in saved_lists] == ["Freezer A audit"]
    assert client.get(f"/api/live-scans/{first['id']}/").json()["scans"][0]["scanned_text"] == "ABC123"
    assert client.get(f"/api/live-scans/{unnamed['id']}/").status_code == 404

    assert client.delete(f"/api/live-scans/{first['id']}/").status_code == 204
    assert client.get("/api/live-scans/saved/").json()["lists"] == []
