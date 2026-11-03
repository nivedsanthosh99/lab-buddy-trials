from django.db import connection
from django.http import Http404, HttpResponse, JsonResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import require_lab_permission
from apps.accounts.login_flow import begin_pending_login, describe_next_login_step
from apps.core.errors import LabBuddyError
from apps.core.lab_setup import create_lab_with_owner
from apps.core.models import Lab
from apps.core.serializers import FirstRunSetupSerializer, LabSettingsSerializer
from apps.core.setup_code import setup_token_is_required, setup_token_matches
from apps.core.throttles import LoginAttemptsPerIpThrottle
from apps.history.recording import record_event


def health(request):
    """For hosting platforms: is the app up and can it reach its database?"""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:
        return JsonResponse({"status": "database_unreachable"}, status=503)
    return JsonResponse({"status": "ok"})


@never_cache
@ensure_csrf_cookie
def single_page_app(request, *args, **kwargs):
    """Serves the React app for every page that isn't the API."""
    try:
        return render(request, "index.html")
    except Exception as missing_template:
        if request.path.startswith("/api/"):
            raise Http404 from missing_template
        return HttpResponse(
            "The Lab Buddy front end has not been built yet. Run `npm run build` in the frontend folder.",
            content_type="text/plain",
            status=503,
        )


class FirstRunSetupView(APIView):
    """The first person to open a new install creates the lab and becomes its owner."""

    permission_classes = [AllowAny]
    throttle_classes = [LoginAttemptsPerIpThrottle]

    def get(self, request):
        return Response({"is_set_up": Lab.objects.exists(), "needs_setup_token": setup_token_is_required()})

    def post(self, request):
        if Lab.objects.exists():
            raise LabBuddyError("This Lab Buddy is already set up.", code="already_set_up")

        form = FirstRunSetupSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        if not setup_token_matches(form.validated_data.get("setup_token")):
            raise LabBuddyError(
                "That setup token is not right. It's the LABBUDDY_SETUP_TOKEN set on the server.",
                code="wrong_setup_token",
                status_code=status.HTTP_403_FORBIDDEN,
                fields={"setup_token": "Not right."},
            )

        lab, owner = create_lab_with_owner(
            lab_name=form.validated_data["lab_name"],
            owner_email=form.validated_data["email"],
            owner_display_name=form.validated_data["display_name"],
            owner_password=form.validated_data["password"],
        )
        begin_pending_login(request, owner)
        return Response(describe_next_login_step(request, owner), status=status.HTTP_201_CREATED)


class LabSettingsView(APIView):
    def get(self, request):
        return Response(LabSettingsSerializer(request.user.lab).data)

    def patch(self, request):
        require_lab_permission(request, "admin.lab_settings")
        form = LabSettingsSerializer(request.user.lab, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="lab.settings_changed",
            summary="Changed lab settings",
            details={"changed": sorted(form.validated_data.keys())},
        )
        return Response(form.data)
