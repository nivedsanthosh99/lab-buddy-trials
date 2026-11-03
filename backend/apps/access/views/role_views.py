from django.db import transaction
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.escalation_guard import require_can_hand_out
from apps.access.models import Role, RolePermission
from apps.access.permission_catalog import PERMISSIONS
from apps.access.policies import require_lab_permission
from apps.access.serializers import RoleSerializer
from apps.history.recording import record_event


def roles_in_lab(request):
    return Role.objects.filter(lab=request.user.lab).prefetch_related("role_permissions")


def set_role_permissions(role, permission_codes):
    RolePermission.objects.filter(role=role).exclude(code__in=permission_codes).delete()
    RolePermission.objects.bulk_create(
        [RolePermission(role=role, code=code) for code in permission_codes], ignore_conflicts=True
    )


class PermissionCatalogView(APIView):
    def get(self, request):
        return Response(
            [{"code": code, "description": description} for code, description in PERMISSIONS.items()]
        )


class RoleListView(APIView):
    def get(self, request):
        return Response(RoleSerializer(roles_in_lab(request), many=True).data)

    def post(self, request):
        require_lab_permission(request, "admin.manage_roles")
        form = RoleSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        permission_codes = set(form.validated_data.pop("permissions", []))
        require_can_hand_out(request, permission_codes)
        with transaction.atomic():
            role = form.save(lab=request.user.lab)
            set_role_permissions(role, permission_codes)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="access.role_created",
            summary=f"Created role “{role.name}”",
            details={"permissions": sorted(permission_codes)},
        )
        return Response(RoleSerializer(role).data, status=status.HTTP_201_CREATED)


class RoleDetailView(APIView):
    def patch(self, request, role_id):
        require_lab_permission(request, "admin.manage_roles")
        role = get_object_or_404(roles_in_lab(request), pk=role_id)
        if role.built_in_key in {"owner", "admin"}:
            raise PermissionDenied("The Owner and Admin roles can't be changed. Make a copy instead.")
        form = RoleSerializer(role, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        new_permission_codes = form.validated_data.pop("permissions", None)
        # Editing a role at all needs every permission in it, before and after the change.
        require_can_hand_out(request, set(new_permission_codes or []) | role.permission_codes)
        with transaction.atomic():
            form.save()
            if new_permission_codes is not None:
                set_role_permissions(role, set(new_permission_codes))
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="access.role_changed",
            summary=f"Changed role “{role.name}”",
            details={"permissions": sorted(role.permission_codes)},
        )
        return Response(RoleSerializer(roles_in_lab(request).get(pk=role.pk)).data)

    def delete(self, request, role_id):
        require_lab_permission(request, "admin.manage_roles")
        role = get_object_or_404(roles_in_lab(request), pk=role_id)
        if role.built_in_key:
            raise PermissionDenied("Built-in roles can't be deleted.")
        if role.grants.exists():
            raise PermissionDenied("This role is still given to someone. Remove those first.")
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="access.role_deleted",
            summary=f"Deleted role “{role.name}”",
        )
        role.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
