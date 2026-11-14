import pytest
from django.core.management import call_command

from apps.accounts.models import User
from apps.core.demo.build import build_demo_lab


@pytest.fixture
def demo_lab(db):
    lab, owner = build_demo_lab(owner_login="admin", owner_password="admin")
    return lab, owner


def sign_in(client, login, password):
    return client.post("/api/auth/sign-in/", {"email": login, "password": password}, format="json")


def test_demo_login_works_only_in_demo_mode(demo_lab, settings):
    from rest_framework.test import APIClient

    settings.DEMO_MODE = True
    assert sign_in(APIClient(), "admin", "admin").status_code == 200

    settings.DEMO_MODE = False
    refused = sign_in(APIClient(), "admin", "admin")
    assert refused.status_code == 403
    assert refused.json()["error"]["code"] == "demo_login_off"


def test_claiming_a_demo_lab_gives_a_real_login_and_requires_an_authenticator(demo_lab, monkeypatch):
    lab, owner = demo_lab
    monkeypatch.setenv("LABFETCH_NEW_OWNER_PASSWORD", "a-long-lab-password-2026")
    call_command("claim_demo_lab", email="Lead@Example.org")

    owner.refresh_from_db()
    lab.refresh_from_db()
    assert owner.email == "lead@example.org"
    assert owner.check_password("a-long-lab-password-2026")
    assert lab.require_two_factor is True
    assert not User.objects.filter(email="admin").exists()
