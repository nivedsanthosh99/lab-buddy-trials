from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers, status
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.escalation_guard import groups_in_lab, require_can_change_group_membership
from apps.access.models import Group, Membership
from apps.access.policies import require_lab_permission
from apps.access.serializers import GroupSerializer, MembershipSerializer
from apps.accounts.models import User
from apps.history.recording import record_event


def check_group_nesting(request, parent, name, existing_group=None):
    """Runs the model's nesting rules (depth, no loops) before anything is saved."""
    group = existing_group or Group(lab=request.user.lab)
    group.parent = parent
    group.name = name
    try:
        group.clean()
    except DjangoValidationError as problem:
        raise serializers.ValidationError(problem.message_dict) from problem


class GroupListView(APIView):
    def get(self, request):
        return Response(GroupSerializer(groups_in_lab(request), many=True).data)

    def post(self, request):
        require_lab_permission(request, "people.manage_groups")
        form = GroupSerializer(data=request.data, context={"lab": request.user.lab})
        form.is_valid(raise_exception=True)
        candidate = form.validated_data
        check_group_nesting(request, candidate.get("parent"), name=candidate["name"])
        group = form.save(lab=request.user.lab)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="people.group_created",
            summary=f"Created group “{group.name}”",
        )
        return Response(GroupSerializer(group).data, status=status.HTTP_201_CREATED)


class GroupDetailView(APIView):
    def patch(self, request, group_id):
        require_lab_permission(request, "people.manage_groups")
        group = get_object_or_404(groups_in_lab(request), pk=group_id)
        form = GroupSerializer(group, data=request.data, partial=True, context={"lab": request.user.lab})
        form.is_valid(raise_exception=True)
        if "parent" in form.validated_data:
            # Moving a group under another changes what its members inherit.
            require_can_change_group_membership(request, group)
            check_group_nesting(
                request,
                form.validated_data["parent"],
                form.validated_data.get("name", group.name),
                existing_group=group,
            )
            if form.validated_data["parent"] is not None:
                require_can_change_group_membership(request, form.validated_data["parent"])
        form.save()
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="people.group_changed",
            summary=f"Changed group “{group.name}”",
        )
        return Response(form.data)

    def delete(self, request, group_id):
        require_lab_permission(request, "people.manage_groups")
        group = get_object_or_404(groups_in_lab(request), pk=group_id)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="people.group_deleted",
            summary=f"Deleted group “{group.name}”",
        )
        group.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MembershipListView(APIView):
    def get(self, request, group_id):
        group = get_object_or_404(groups_in_lab(request), pk=group_id)
        return Response(
            MembershipSerializer(group.memberships.select_related("user", "group"), many=True).data
        )

    def post(self, request, group_id):
        require_lab_permission(request, "people.manage_groups")
        group = get_object_or_404(groups_in_lab(request), pk=group_id)
        require_can_change_group_membership(request, group)
        person = get_object_or_404(User, lab=request.user.lab, pk=request.data.get("user"))
        membership, _ = Membership.objects.get_or_create(user=person, group=group)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="people.added_to_group",
            summary=f"Added {person.display_name} to “{group.name}”",
        )
        return Response(MembershipSerializer(membership).data, status=status.HTTP_201_CREATED)


class MembershipDetailView(APIView):
    def delete(self, request, group_id, membership_id):
        require_lab_permission(request, "people.manage_groups")
        membership = get_object_or_404(
            Membership, pk=membership_id, group_id=group_id, group__lab=request.user.lab
        )
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="people.removed_from_group",
            summary=f"Removed {membership.user.display_name} from “{membership.group.name}”",
        )
        membership.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
