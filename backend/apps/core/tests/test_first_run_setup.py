import pytest
from rest_framework.test import APIClient

from apps.core.models import Lab
from apps.core.setup_code import get_setup_code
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
def test_setup_needs_the_code_from_the_server_log(setup_form):
    client = APIClient()
    assert client.get("/api/setup/").json() == {"is_set_up": False}

    wrong = client.post("/api/setup/", {**setup_form, "setup_code": "guess"}, format="json")
    assert wrong.status_code == 403
    assert not Lab.objects.exists()

    right = client.post("/api/setup/", {**setup_form, "setup_code": get_setup_code()}, format="json")
    assert right.status_code == 201
    assert right.json()["next_step"] == "enroll_two_factor"

    again = client.post("/api/setup/", {**setup_form, "setup_code": get_setup_code()}, format="json")
    assert again.status_code == 400
    assert Lab.objects.count() == 1


def test_security_headers_are_set(client, db):
    response = client.get("/health")
    assert response.status_code == 200
    assert "default-src 'self'" in response["Content-Security-Policy"]
    assert response["X-Frame-Options"] == "DENY"
    assert response["X-Content-Type-Options"] == "nosniff"
