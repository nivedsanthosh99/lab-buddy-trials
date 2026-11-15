"""The steps between "password accepted" and "signed in".

After the password is checked, the user is *pending*: the session only
remembers who they claim to be. They are signed in (Django ``login``) only
after the authenticator-app step. A pending login expires after 10 minutes.

    password ok ──► has an authenticator app?  ── yes ──► verify code ──► signed in
                         │ no
                         ▼
                lab requires one? ── yes ──► enroll app ──► signed in
                         │ no
                         ▼
                     signed in
"""

import time

from django.contrib.auth import login

from apps.accounts.models import User
from apps.history.recording import record_event

PENDING_USER_KEY = "pending_login_user_id"
PENDING_STARTED_KEY = "pending_login_started_at"
PENDING_LIFETIME_SECONDS = 10 * 60

STEP_VERIFY_TWO_FACTOR = "verify_two_factor"
STEP_ENROLL_TWO_FACTOR = "enroll_two_factor"
STEP_SIGNED_IN = "signed_in"


def begin_pending_login(request, user):
    # A fresh session key stops anyone who planted a session ID beforehand.
    request.session.cycle_key()
    request.session[PENDING_USER_KEY] = user.pk
    request.session[PENDING_STARTED_KEY] = int(time.time())


def get_pending_user(request):
    user_id = request.session.get(PENDING_USER_KEY)
    started_at = request.session.get(PENDING_STARTED_KEY, 0)
    if not user_id or time.time() - started_at > PENDING_LIFETIME_SECONDS:
        return None
    return User.objects.filter(pk=user_id, is_active=True).select_related("lab").first()


def forget_pending_login(request):
    request.session.pop(PENDING_USER_KEY, None)
    request.session.pop(PENDING_STARTED_KEY, None)


def describe_next_login_step(request, user):
    """Moves a pending user one step on and says what the browser shows next."""
    if user.has_two_factor:
        return {"next_step": STEP_VERIFY_TWO_FACTOR}
    if user.lab.require_two_factor:
        return {"next_step": STEP_ENROLL_TWO_FACTOR}
    complete_login(request, user)
    return {"next_step": STEP_SIGNED_IN}


def complete_login(request, user, method="password"):
    forget_pending_login(request)
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    record_event(
        lab=user.lab,
        actor=user,
        kind="account.signed_in",
        summary="Signed in",
        details={"method": method, "ip_address": client_ip_address(request)},
    )


def client_ip_address(request):
    # REMOTE_ADDR is the only address that can't be faked by the browser.
    return request.META.get("REMOTE_ADDR", "")
