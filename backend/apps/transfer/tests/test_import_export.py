import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from openpyxl import Workbook

from apps.items.models import Item
from apps.items.services.creation import create_item
from apps.transfer.exporting import make_cell_safe


def upload(client, file_name, content, **extra):
    return client.post(
        "/api/imports/", {"file": SimpleUploadedFile(file_name, content), **extra}, format="multipart"
    )


CSV_FILE = (
    "Sample name,Location,Slot,Conc,Expiry\n"
    "pUC19,Freezer 1 > Rack A > Box 1,A1,50 ng/µL,2027-01-01\n"
    "pET28a,Box 1,A2,,\n"
    "Bad slot,Box 1,Z9,,\n"
    "Bad date,Box 1,A3,,yesterday\n"
).encode()


def test_csv_import_preview_save_and_undo(owner, freezer_with_box, client_for):
    client = client_for(owner)
    uploaded = upload(client, "plasmids.csv", CSV_FILE).json()
    job_id = uploaded["job"]["id"]
    mapping = uploaded["job"]["column_mapping"]
    assert mapping == {"0": "name", "1": "location", "2": "slot", "3": "concentration", "4": "expiry_date"}

    preview = client.post(
        f"/api/imports/{job_id}/preview/", {"column_mapping": mapping}, format="json"
    ).json()
    assert preview["results"]["rows_ok"] == 2
    assert preview["results"]["rows_with_problems"] == 2
    assert Item.objects.count() == 0  # A preview saves nothing.

    saved = client.post(f"/api/imports/{job_id}/save/", {"column_mapping": mapping}, format="json").json()
    assert len(saved["job"]["created_item_ids"]) == 2
    assert Item.objects.get(name="pUC19").concentration == "50 ng/µL"

    client.post(f"/api/imports/{job_id}/undo/", {}, format="json")
    assert Item.objects.filter(deleted_at__isnull=True).count() == 0


def test_excel_import(owner, freezer_with_box, client_for):
    workbook = Workbook()
    sheet = workbook.active
    sheet.append(["Name", "Notes"])
    sheet.append(["From Excel", "hello"])
    excel_bytes = io.BytesIO()
    workbook.save(excel_bytes)

    client = client_for(owner)
    box = freezer_with_box[2]
    uploaded = upload(client, "sheet.xlsx", excel_bytes.getvalue(), target_storage_node=box.pk).json()
    saved = client.post(
        f"/api/imports/{uploaded['job']['id']}/save/",
        {"column_mapping": uploaded["job"]["column_mapping"]},
        format="json",
    )
    item = Item.objects.get(pk=saved.json()["job"]["created_item_ids"][0])
    assert (item.storage_node_id, item.slot_row, item.slot_column) == (box.pk, 1, 1)


def test_import_needs_permission(lab, make_person, client_for):
    viewer = make_person("Vic Viewer", "viewer")
    assert upload(client_for(viewer), "x.csv", CSV_FILE).status_code == 403


def test_unknown_file_types_are_refused(owner, client_for):
    assert upload(client_for(owner), "evil.exe", b"MZ").status_code == 400


def test_exported_cells_cannot_run_as_formulas():
    assert make_cell_safe('=HYPERLINK("http://evil")') == '\'=HYPERLINK("http://evil")'
    assert make_cell_safe("@SUM(A1)") == "'@SUM(A1)"
    assert make_cell_safe("pUC19") == "pUC19"


def test_export_includes_only_visible_items(lab, owner, freezer_with_box, make_person, client_for):
    box = freezer_with_box[2]
    create_item(lab=lab, actor=owner, name="=1+1 shared", storage_node=box, slot_row=1, slot_column=1)
    create_item(
        lab=lab,
        actor=owner,
        name="Private one",
        storage_node=box,
        slot_row=1,
        slot_column=2,
        visibility="private",
    )
    researcher = make_person("Rae Researcher", "researcher")
    exported = b"".join(client_for(researcher).get("/api/export/items.csv").streaming_content).decode()
    assert "'=1+1 shared" in exported
    assert "Private one" not in exported


@pytest.mark.django_db(transaction=True)
def test_backup_download_is_for_admins_only(lab, owner, make_person, client_for):
    researcher = make_person("Rae Researcher", "researcher")
    assert client_for(researcher).post("/api/backup/").status_code == 403
    response = client_for(owner).post("/api/backup/")
    assert response.status_code == 200
    assert b"".join(response.streaming_content).startswith(b"SQLite format 3")
