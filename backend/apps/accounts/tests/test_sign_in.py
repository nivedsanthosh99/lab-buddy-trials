"""The whole sign-in journey, through the real API (CSRF checks on)."""

import pyotp
import pytest
from rest_framework.test import APIClient

from apps.accounts.models import TwoFactorDevice
from apps.accounts.secret_box import decrypt_text
from conftest import STRONG_PASSWORD


def csrf_client():
    client = APIClient(enforce_csrf_checks=True)
    client.get("/api/auth/session/")  # Sets the CSRF cookie, as the React app does on load.
    return client


def post(client, url, data):
    return client.post(url, data, format="json", HTTP_X_CSRFTOKEN=client.cookies["labfetch_csrftoken"].value)


def current_code(user):
    device = TwoFactorDevice.objects.get(user=user)
    return pyotp.TOTP(decrypt_text(device.encrypted_secret)).now()


@pytest.fixture
def lab_requiring_two_factor(lab):
    lab.require_two_factor = True
    lab.save()
    return lab


def enroll(client, user):
    enrollment = client.get("/api/auth/two-factor/enrollment/")
    assert enrollment.status_code == 200
    assert "<svg" in enrollment.json()["qr_code_svg"]
    return post(client, "/api/auth/two-factor/enrollment/", {"code": current_code(user)})


def test_new_user_must_set_up_authenticator_app_then_is_signed_in(lab_requiring_two_factor, owner):
    client = csrf_client()
    response = post(client, "/api/auth/sign-in/", {"email": "OWNER@example.org", "password": STRONG_PASSWORD})
    assert response.json()["next_step"] == "enroll_two_factor"
    assert client.get("/api/dashboard/").status_code == 403  # Not signed in yet.

    confirmation = enroll(client, owner)
    assert confirmation.json()["next_step"] == "signed_in"
    assert len(confirmation.json()["recovery_codes"]) == 10
    assert client.get("/api/dashboard/").status_code == 200


def test_second_sign_in_asks_for_code_and_rejects_reused_code(lab_requiring_two_factor, owner):
    first_client = csrf_client()
    post(first_client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    enroll(first_client, owner)

    client = csrf_client()
    response = post(client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    assert response.json()["next_step"] == "verify_two_factor"

    # The code used for enrollment was already used once, so it is refused now.
    reused = post(client, "/api/auth/sign-in/two-factor/", {"code": current_code(owner)})
    assert reused.status_code == 400
    assert client.get("/api/dashboard/").status_code == 403


def test_recovery_code_works_once(lab_requiring_two_factor, owner):
    first_client = csrf_client()
    post(first_client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    recovery_codes = enroll(first_client, owner).json()["recovery_codes"]

    client = csrf_client()
    post(client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    assert (
        post(client, "/api/auth/sign-in/recovery-code/", {"code": recovery_codes[0].lower()}).status_code
        == 200
    )

    other_client = csrf_client()
    post(other_client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    assert (
        post(other_client, "/api/auth/sign-in/recovery-code/", {"code": recovery_codes[0]}).status_code == 400
    )


def test_wrong_password_gives_the_same_answer_as_unknown_email(lab, owner):
    client = csrf_client()
    wrong_password = post(client, "/api/auth/sign-in/", {"email": owner.email, "password": "not it at all"})
    unknown_email = post(
        client, "/api/auth/sign-in/", {"email": "nobody@example.org", "password": "not it at all"}
    )
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


def test_account_locks_after_ten_wrong_passwords(lab, owner, settings):
    settings.REST_FRAMEWORK = {
        **settings.REST_FRAMEWORK,
        "DEFAULT_THROTTLE_RATES": {
            **settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"],
            "login_attempts_per_ip": "1000/minute",
        },
    }
    client = csrf_client()
    for _ in range(10):
        post(client, "/api/auth/sign-in/", {"email": owner.email, "password": "wrong password!"})
    locked = post(client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    assert locked.status_code == 429


def test_sign_in_without_csrf_token_is_refused(lab, owner):
    client = APIClient(enforce_csrf_checks=True)
    response = client.post(
        "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD}, format="json"
    )
    assert response.status_code == 403


def test_deactivated_person_loses_access_immediately(lab, owner, make_person, client_for):
    researcher = make_person("Rae Researcher", "researcher")
    client = client_for(researcher)
    assert client.get("/api/dashboard/").status_code == 200
    researcher.is_active = False
    researcher.save()
    assert client.get("/api/dashboard/").status_code == 403


def test_switching_on_the_requirement_blocks_people_without_an_app(lab, owner, client_for):
    client = client_for(owner)
    lab.require_two_factor = True
    lab.save()
    response = client.get("/api/dashboard/")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "two_factor_enrollment_required"


def test_invitation_link_sets_password_once(lab, owner, client_for):
    admin_client = client_for(owner)
    invite = admin_client.post(
        "/api/people/", {"email": "new@example.org", "display_name": "Nia New"}, format="json"
    )
    assert invite.status_code == 201
    token = invite.json()["invitation_path"].rsplit("/", 1)[1]

    client = csrf_client()
    assert client.get(f"/api/auth/invitations/{token}/").json()["email"] == "new@example.org"
    accepted = post(client, f"/api/auth/invitations/{token}/", {"password": STRONG_PASSWORD})
    assert accepted.json()["next_step"] == "signed_in"
    assert (
        post(csrf_client(), f"/api/auth/invitations/{token}/", {"password": STRONG_PASSWORD}).status_code
        == 404
    )


def test_weak_password_is_refused(lab, owner, client_for):
    client = client_for(owner)
    response = client.post(
        "/api/auth/password/",
        {"current_password": STRONG_PASSWORD, "new_password": "password"},
        format="json",
    )
    assert response.status_code == 400


def test_reloading_the_setup_screen_keeps_the_same_qr_code(lab_requiring_two_factor, owner):
    client = csrf_client()
    post(client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    scanned_secret = client.get("/api/auth/two-factor/enrollment/").json()["secret"]
    assert client.get("/api/auth/two-factor/enrollment/").json()["secret"] == scanned_secret

    confirmation = post(
        client, "/api/auth/two-factor/enrollment/", {"code": pyotp.TOTP(scanned_secret).now()}
    )
    assert confirmation.json()["next_step"] == "signed_in"


def test_start_over_gives_a_new_qr_code(lab_requiring_two_factor, owner):
    client = csrf_client()
    post(client, "/api/auth/sign-in/", {"email": owner.email, "password": STRONG_PASSWORD})
    first_secret = client.get("/api/auth/two-factor/enrollment/").json()["secret"]
    assert client.get("/api/auth/two-factor/enrollment/?start_over=true").json()["secret"] != first_secret
