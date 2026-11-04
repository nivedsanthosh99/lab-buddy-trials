import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.core.models import Lab
from apps.items.models import Item
from apps.scanning.models import PendingScan
from apps.storage.models import StorageNode


@pytest.fixture
def demo_lab(db):
    call_command("load_demo_data", "--admin-login", "--if-empty", verbosity=0)
    return Lab.objects.get()


def sign_in(client, login, password):
    client.get("/api/auth/session/")
    return client.post(
        "/api/auth/sign-in/",
        {"email": login, "password": password},
        format="json",
        HTTP_X_CSRFTOKEN=client.cookies["labfetch_csrftoken"].value,
    )


def test_admin_signs_in_with_admin_and_no_authenticator_step(demo_lab):
    client = APIClient(enforce_csrf_checks=True)
    assert sign_in(client, "admin", "admin").json() == {"next_step": "signed_in"}
    assert client.get("/api/dashboard/").status_code == 200


def test_demo_lab_has_realistic_content(demo_lab):
    assert Item.objects.filter(lab=demo_lab).count() > 50
    assert StorageNode.objects.filter(lab=demo_lab, kind="freezer").count() == 2
    assert PendingScan.objects.filter(lab=demo_lab).count() == 3
    assert User.objects.filter(lab=demo_lab).count() == 4
    assert Item.objects.filter(lab=demo_lab, made_from__isnull=False).exists()  # aliquots
    assert Item.objects.filter(lab=demo_lab, status="taken_out").exists()


def test_running_it_again_changes_nothing(demo_lab):
    items_before = Item.objects.count()
    call_command("load_demo_data", "--admin-login", "--if-empty", verbosity=0)
    assert Lab.objects.count() == 1
    assert Item.objects.count() == items_before


def test_private_demo_box_is_hidden_from_people_outside_the_group(demo_lab, client_for):
    tom = User.objects.get(email="tom@demo.labfetch")
    names = [item["name"] for item in client_for(tom).get("/api/items/?page_size=200").json()["results"]]
    assert "Colon organoid line 3" not in names
    rae = User.objects.get(email="rae@demo.labfetch")
    names = [item["name"] for item in client_for(rae).get("/api/items/?page_size=200").json()["results"]]
    assert "Colon organoid line 3" in names


def test_session_says_whether_demo_mode_is_on(db, settings):
    settings.DEMO_MODE = True
    assert APIClient().get("/api/auth/session/").json()["demo_mode"] is True
    settings.DEMO_MODE = False
    assert APIClient().get("/api/auth/session/").json()["demo_mode"] is False
