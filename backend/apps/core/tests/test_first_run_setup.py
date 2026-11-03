import pytest
from rest_framework.test import APIClient

from apps.access.models import Grant
from apps.core.models import Lab
from conftest import STRONG_PASSWORD


@pytest.fixture
def setup_form():
    return {
        "lab_name": "Sharma Lab",
        "display_name": "Sam",
        "email": "sam@example.org",
        "password": STRONG_PASSWORD,
    }


@pytest.mark.django_db
def test_first_person_becomes_owner_and_setup_only_happens_once(setup_form):
    client = APIClient()
    assert client.get("/api/setup/").json() == {"is_set_up": False, "needs_setup_token": False}

    response = client.post("/api/setup/", setup_form, format="json")
    assert response.status_code == 201
    assert response.json()["next_step"] == "enroll_two_factor"
    assert Grant.objects.filter(user__email="sam@example.org", role__built_in_key="owner").exists()

    second_attempt = APIClient().post(
        "/api/setup/", {**setup_form, "email": "someone@else.org"}, format="json"
    )
    assert second_attempt.status_code == 400
    assert Lab.objects.count() == 1


@pytest.mark.django_db
def test_optional_setup_token_is_checked_when_set(setup_form, settings):
    settings.SETUP_TOKEN = "only the installer knows this"
    client = APIClient()
    assert client.get("/api/setup/").json()["needs_setup_token"] is True

    assert client.post("/api/setup/", setup_form, format="json").status_code == 403
    assert (
        client.post("/api/setup/", {**setup_form, "setup_token": "guess"}, format="json").status_code == 403
    )
    assert not Lab.objects.exists()

    right = client.post(
        "/api/setup/", {**setup_form, "setup_token": "only the installer knows this"}, format="json"
    )
    assert right.status_code == 201


def test_security_headers_are_set(client, db):
    response = client.get("/health")
    assert response.status_code == 200
    assert "default-src 'self'" in response["Content-Security-Policy"]
    assert response["X-Frame-Options"] == "DENY"
    assert response["X-Content-Type-Options"] == "nosniff"
