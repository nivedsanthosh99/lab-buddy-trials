from django.db import transaction
from rest_framework import status
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.escalation_guard import require_can_give_role, require_not_last_owner_grant
from apps.access.models import Grant
from apps.access.policies import require_lab_permission
from apps.access.serializers import GrantSerializer
from apps.history.recording import record_event


def grants_in_lab(request):
    return Grant.objects.filter(lab=request.user.lab).select_related(
        "user", "group", "role", "scope_storage_node", "scope_group", "scope_item_type"
    )


class GrantListView(APIView):
    def get(self, request):
        require_lab_permission(request, "people.assign_roles")
        grants = grants_in_lab(request)
        if request.query_params.get("user", "").isdigit():
            grants = grants.filter(user_id=request.query_params["user"])
        if request.query_params.get("group", "").isdigit():
            grants = grants.filter(group_id=request.query_params["group"])
        return Response(GrantSerializer(grants, many=True).data)

    def post(self, request):
        require_lab_permission(request, "people.assign_roles")
        form = GrantSerializer(data=request.data, context={"lab": request.user.lab})
        form.is_valid(raise_exception=True)
        require_can_give_role(request, form.validated_data["role"])
        with transaction.atomic():
            grant = form.save(lab=request.user.lab, created_by=request.user)
            record_event(
                lab=request.user.lab,
                actor=request.user,
                kind="access.role_given",
                summary=f"Gave {grant.role.name} to {GrantSerializer(grant).data['principal_name']} on {GrantSerializer(grant).data['scope_name']}",
                details={"grant_id": grant.pk},
            )
        return Response(GrantSerializer(grant).data, status=status.HTTP_201_CREATED)


class GrantDetailView(APIView):
    def delete(self, request, grant_id):
        require_lab_permission(request, "people.assign_roles")
        grant = get_object_or_404(grants_in_lab(request), pk=grant_id)
        require_can_give_role(request, grant.role)
        require_not_last_owner_grant(grant)
        description = GrantSerializer(grant).data
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="access.role_removed",
            summary=f"Removed {description['role_name']} from {description['principal_name']} on {description['scope_name']}",
        )
        grant.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
