"""Sign in, two-factor, sign out, passwords and invitations.

Every view here answers in the same way whether an email exists or not,
so the sign-in form can't be used to find out who has an account.
"""

from django.conf import settings
from django.contrib.auth import authenticate, logout, update_session_auth_hash
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import build_access_profile
from apps.accounts import login_failures, two_factor
from apps.accounts.invitations import accept_invitation, find_usable_invitation
from apps.accounts.login_flow import (
    STEP_SIGNED_IN,
    begin_pending_login,
    complete_login,
    describe_next_login_step,
    get_pending_user,
)
from apps.accounts.serializers import (
    ChangePasswordSerializer,
    CodeSerializer,
    ConfirmPasswordSerializer,
    CurrentUserSerializer,
    NewPasswordSerializer,
    SignInSerializer,
)
from apps.core.demo.credentials import is_demo_login
from apps.core.errors import LabFetchError
from apps.core.models import Lab
from apps.core.throttles import LoginAttemptsPerIpThrottle, TwoFactorAttemptsThrottle
from apps.history.recording import record_event

WRONG_DETAILS_MESSAGE = "That email and password don't match an account."
LOCKED_OUT_MESSAGE = "Too many attempts. Please wait 15 minutes and try again."


def locked_out_error():
    return LabFetchError(LOCKED_OUT_MESSAGE, code="locked_out", status_code=429)


def require_pending_user(request):
    pending_user = get_pending_user(request)
    if pending_user is None:
        raise LabFetchError(
            "Your sign-in has expired. Please start again.",
            code="sign_in_expired",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return pending_user


@method_decorator(ensure_csrf_cookie, name="dispatch")
class SessionView(APIView):
    """What the browser needs to know on page load: who is signed in, and can do what.

    It also sets the CSRF cookie, which the React app sends back as a header.
    """

    permission_classes = [AllowAny]

    def get(self, request):
        user = request.user
        if not user.is_authenticated:
            pending_user = get_pending_user(request)
            return Response(
                {
                    "is_set_up": Lab.objects.exists(),
                    "demo_mode": settings.DEMO_MODE,
                    "signed_in": False,
                    "pending_step": describe_pending_step(pending_user),
                }
            )

        access_profile = build_access_profile(user)
        return Response(
            {
                "is_set_up": True,
                "demo_mode": settings.DEMO_MODE,
                "signed_in": True,
                "needs_two_factor_enrollment": user.lab.require_two_factor and not user.has_two_factor,
                "user": CurrentUserSerializer(user).data,
                "lab_permissions": sorted(access_profile.lab_wide_permissions),
                "any_scope_permissions": sorted(access_profile.permissions_anywhere),
            }
        )


def describe_pending_step(pending_user):
    if pending_user is None:
        return None
    if pending_user.has_two_factor:
        return "verify_two_factor"
    return "enroll_two_factor"


class SignInView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginAttemptsPerIpThrottle]

    def post(self, request):
        form = SignInSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        email = form.validated_data["email"]

        if login_failures.is_locked_out(email):
            raise locked_out_error()

        user = authenticate(request, username=email, password=form.validated_data["password"])
        if user is None:
            login_failures.record_failure(email)
            raise LabFetchError(WRONG_DETAILS_MESSAGE, code="wrong_details", status_code=401)

        # admin / admin works only while demo mode is on. Otherwise a demo lab
        # kept after switching demo mode off would have a well-known login.
        if not settings.DEMO_MODE and is_demo_login(email, form.validated_data["password"]):
            raise LabFetchError(
                "The demo login (admin / admin) only works in demo mode. To keep this lab, run "
                "“python manage.py claim_demo_lab --email you@your-lab.org” on the server to give it "
                "a real owner, or turn demo mode back on.",
                code="demo_login_off",
                status_code=403,
            )

        begin_pending_login(request, user)
        return Response(describe_next_login_step(request, user))


class VerifyTwoFactorView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [TwoFactorAttemptsThrottle]

    def post(self, request):
        pending_user = require_pending_user(request)
        form = CodeSerializer(data=request.data)
        form.is_valid(raise_exception=True)

        if login_failures.is_locked_out(pending_user.email):
            raise locked_out_error()

        device = getattr(pending_user, "two_factor_device", None)
        if device is None or not two_factor.code_is_valid(device, form.validated_data["code"]):
            login_failures.record_failure(pending_user.email)
            raise LabFetchError("That code didn't work. Try the newest one.", code="wrong_code")

        login_failures.clear_failures(pending_user.email)
        complete_login(request, pending_user, method="authenticator_app")
        return Response({"next_step": STEP_SIGNED_IN})


class SignInWithRecoveryCodeView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [TwoFactorAttemptsThrottle]

    def post(self, request):
        pending_user = require_pending_user(request)
        form = CodeSerializer(data=request.data)
        form.is_valid(raise_exception=True)

        if login_failures.is_locked_out(pending_user.email):
            raise locked_out_error()
        if not two_factor.use_recovery_code(pending_user, form.validated_data["code"]):
            login_failures.record_failure(pending_user.email)
            raise LabFetchError("That recovery code didn't work.", code="wrong_code")

        login_failures.clear_failures(pending_user.email)
        complete_login(request, pending_user, method="recovery_code")
        remaining_codes = pending_user.recovery_codes.filter(used_at__isnull=True).count()
        return Response({"next_step": STEP_SIGNED_IN, "recovery_codes_left": remaining_codes})


class TwoFactorEnrollmentView(APIView):
    """Set up an authenticator app, either while signing in or once signed in."""

    permission_classes = [AllowAny]
    throttle_classes = [TwoFactorAttemptsThrottle]

    def enrolling_user(self, request):
        if request.user.is_authenticated:
            if request.user.has_two_factor:
                raise LabFetchError(
                    "You already have an authenticator app. Remove it first to set up a new one.",
                    code="already_enrolled",
                )
            return request.user
        pending_user = require_pending_user(request)
        if pending_user.has_two_factor:
            raise LabFetchError("Enter a code from your authenticator app.", code="already_enrolled")
        return pending_user

    def get(self, request):
        user = self.enrolling_user(request)
        start_over = request.query_params.get("start_over") == "true"
        plain_secret = two_factor.start_enrollment(user, start_over=start_over)
        return Response(two_factor.describe_enrollment(user, plain_secret))

    def post(self, request):
        user = self.enrolling_user(request)
        form = CodeSerializer(data=request.data)
        form.is_valid(raise_exception=True)

        device = getattr(user, "two_factor_device", None)
        recovery_codes = device and two_factor.confirm_enrollment(device, form.validated_data["code"])
        if not recovery_codes:
            raise LabFetchError(
                "That code didn't match. Type the newest code from the LabFetch entry in your app, "
                "and check that your phone sets its time automatically.",
                code="wrong_code",
            )

        record_event(
            lab=user.lab, actor=user, kind="account.two_factor_added", summary="Set up an authenticator app"
        )
        if not request.user.is_authenticated:
            complete_login(request, user, method="authenticator_app")
        return Response({"next_step": STEP_SIGNED_IN, "recovery_codes": recovery_codes})


class RemoveOwnTwoFactorView(APIView):
    def post(self, request):
        form = ConfirmPasswordSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        if not request.user.check_password(form.validated_data["password"]):
            raise LabFetchError("That password is not right.", code="wrong_password")
        if request.user.lab.require_two_factor:
            raise LabFetchError(
                "Your lab requires an authenticator app. Set up the new one straight after this.",
                code="two_factor_required",
            )
        two_factor.remove_two_factor(request.user)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="account.two_factor_removed",
            summary="Removed their authenticator app",
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class NewRecoveryCodesView(APIView):
    def post(self, request):
        form = ConfirmPasswordSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        if not request.user.check_password(form.validated_data["password"]):
            raise LabFetchError("That password is not right.", code="wrong_password")
        if not request.user.has_two_factor:
            raise LabFetchError("Set up an authenticator app first.", code="no_two_factor")
        recovery_codes = two_factor.create_new_recovery_codes(request.user)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="account.recovery_codes_replaced",
            summary="Created new recovery codes",
        )
        return Response({"recovery_codes": recovery_codes})


class SignOutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)  # Also deletes the session, including any pending login.
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChangePasswordView(APIView):
    def post(self, request):
        form = ChangePasswordSerializer(data=request.data, context={"user": request.user})
        form.is_valid(raise_exception=True)
        request.user.set_password(form.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        # Signs out every other session, keeps this one.
        update_session_auth_hash(request, request.user)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="account.password_changed",
            summary="Changed their password",
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProfileView(APIView):
    def patch(self, request):
        form = CurrentUserSerializer(request.user, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
        return Response(form.data)


class InvitationView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginAttemptsPerIpThrottle]

    def get(self, request, token):
        invitation = find_usable_invitation(token)
        if invitation is None:
            raise LabFetchError(
                "This invitation link has expired or was already used.",
                code="invitation_unusable",
                status_code=404,
            )
        return Response(
            {
                "email": invitation.user.email,
                "display_name": invitation.user.display_name,
                "lab_name": invitation.user.lab.name,
            }
        )

    def post(self, request, token):
        invitation = find_usable_invitation(token)
        if invitation is None:
            raise LabFetchError(
                "This invitation link has expired or was already used.",
                code="invitation_unusable",
                status_code=404,
            )
        form = NewPasswordSerializer(data=request.data, context={"user": invitation.user})
        form.is_valid(raise_exception=True)
        user = accept_invitation(invitation, form.validated_data["password"])
        record_event(
            lab=user.lab, actor=user, kind="account.invitation_accepted", summary="Accepted their invitation"
        )
        begin_pending_login(request, user)
        return Response(describe_next_login_step(request, user))
