"""Admin pages for people: list, invite, deactivate, reset authenticator app."""

from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.escalation_guard import (
    is_owner,
    require_can_change_group_membership,
    require_can_give_role,
    require_not_last_owner,
)
from apps.access.models import Grant, Group, Membership, Role
from apps.access.policies import get_access_profile, require_lab_permission
from apps.access.serializers import InvitePersonSerializer, PersonSerializer
from apps.accounts.invitations import create_invitation
from apps.accounts.models import User
from apps.accounts.two_factor import remove_two_factor
from apps.core.errors import LabFetchError
from apps.history.recording import record_event


def people_in_lab(request):
    return User.objects.filter(lab=request.user.lab).prefetch_related("memberships")


class PeopleListView(APIView):
    def get(self, request):
        # Everyone can see the list of names (needed to pick an item's owner);
        # only admins see emails and account details.
        people = people_in_lab(request).filter(is_active=True)
        if not get_access_profile(request).has_lab_permission("people.invite"):
            return Response([{"id": person.pk, "display_name": person.display_name} for person in people])
        return Response(PersonSerializer(people_in_lab(request), many=True).data)

    def post(self, request):
        """Creates the account and returns a one-time link for the person to set a password."""
        require_lab_permission(request, "people.invite")
        form = InvitePersonSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        submitted = form.validated_data

        role = (
            get_object_or_404(Role, lab=request.user.lab, pk=submitted["role"])
            if submitted.get("role")
            else None
        )
        groups = list(Group.objects.filter(lab=request.user.lab, pk__in=submitted.get("group_ids", [])))
        if role:
            require_can_give_role(request, role)
        for group in groups:
            require_can_change_group_membership(request, group)

        with transaction.atomic():
            new_person = User.objects.create_user(
                email=submitted["email"], display_name=submitted["display_name"], lab=request.user.lab
            )
            if role:
                Grant.objects.create(
                    lab=request.user.lab,
                    user=new_person,
                    role=role,
                    scope_type=Grant.SCOPE_LAB,
                    created_by=request.user,
                )
            for group in groups:
                Membership.objects.create(user=new_person, group=group)
            invitation_token = create_invitation(user=new_person, created_by=request.user)
            record_event(
                lab=request.user.lab,
                actor=request.user,
                kind="people.invited",
                summary=f"Invited {new_person.display_name}",
                details={"user_id": new_person.pk},
            )

        return Response(
            {
                "person": PersonSerializer(new_person).data,
                "invitation_path": f"/invitation/{invitation_token}",
            },
            status=status.HTTP_201_CREATED,
        )


class PersonActionView(APIView):
    def post(self, request, person_id, action):
        require_lab_permission(request, "people.invite")
        person = get_object_or_404(people_in_lab(request), pk=person_id)
        if is_owner(person) and not is_owner(request.user):
            raise PermissionDenied("Only an Owner can change another Owner's account.")
        handler = getattr(self, f"do_{action.replace('-', '_')}", None)
        if handler is None:
            raise LabFetchError("Unknown action.", code="unknown_action", status_code=404)
        return handler(request, person)

    def do_new_invitation_link(self, request, person):
        if person.has_usable_password():
            raise LabFetchError("This person has already set a password.", code="already_joined")
        invitation_token = create_invitation(user=person, created_by=request.user)
        return Response({"invitation_path": f"/invitation/{invitation_token}"})

    def do_deactivate(self, request, person):
        if person.pk == request.user.pk:
            raise LabFetchError("You can't deactivate yourself.", code="cannot_deactivate_self")
        require_not_last_owner(person)
        person.is_active = False
        person.deactivated_at = timezone.now()
        person.save(update_fields=["is_active", "deactivated_at"])
        # Their sessions stop working at once: inactive users fail every API check.
        record_event(
            lab=person.lab,
            actor=request.user,
            kind="people.deactivated",
            summary=f"Deactivated {person.display_name}",
            details={"user_id": person.pk},
        )
        return Response(PersonSerializer(person).data)

    def do_reactivate(self, request, person):
        person.is_active = True
        person.deactivated_at = None
        person.save(update_fields=["is_active", "deactivated_at"])
        record_event(
            lab=person.lab,
            actor=request.user,
            kind="people.reactivated",
            summary=f"Reactivated {person.display_name}",
            details={"user_id": person.pk},
        )
        return Response(PersonSerializer(person).data)

    def do_reset_two_factor(self, request, person):
        """For a lost phone: they set up a new authenticator app at their next sign-in."""
        remove_two_factor(person)
        record_event(
            lab=person.lab,
            actor=request.user,
            kind="people.two_factor_reset",
            summary=f"Reset the authenticator app of {person.display_name}",
            details={"user_id": person.pk},
        )
        return Response(PersonSerializer(person).data)
