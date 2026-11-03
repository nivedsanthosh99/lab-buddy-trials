"""Stops people from giving out more power than they have themselves.

Without this, someone allowed to assign roles could make themselves Owner.
Rules:
  * You can only give (or build) a role whose permissions you all have lab-wide.
  * Only an Owner can give the Owner role.
  * The last Owner can't be removed or deactivated, so a lab can't lock itself out.
"""

from rest_framework.exceptions import PermissionDenied

from apps.access.models import Grant, Group
from apps.access.policies import get_access_profile


def require_can_hand_out(request, permission_codes):
    missing_codes = set(permission_codes) - get_access_profile(request).lab_wide_permissions
    if missing_codes:
        raise PermissionDenied(
            "You can't give permissions you don't have yourself: " + ", ".join(sorted(missing_codes))
        )


def require_can_give_role(request, role):
    if role.built_in_key == "owner" and not is_owner(request.user):
        raise PermissionDenied("Only an Owner can make someone else an Owner.")
    require_can_hand_out(request, role.permission_codes)


def require_can_change_group_membership(request, group):
    """Joining a group gives its grants, so the same rule applies."""
    groups_with_ancestors = [group, *group.ancestors()]
    for group_grant in Grant.objects.filter(group__in=groups_with_ancestors).select_related("role"):
        require_can_give_role(request, group_grant.role)


def is_owner(user):
    return Grant.objects.filter(
        lab=user.lab, user=user, role__built_in_key="owner", scope_type=Grant.SCOPE_LAB
    ).exists()


def count_active_owners(lab):
    return (
        Grant.objects.filter(
            lab=lab, role__built_in_key="owner", scope_type=Grant.SCOPE_LAB, user__is_active=True
        )
        .values("user")
        .distinct()
        .count()
    )


def require_not_last_owner_grant(grant):
    if grant.role.built_in_key == "owner" and grant.user_id and count_active_owners(grant.lab) <= 1:
        raise PermissionDenied("This is the last Owner. Make someone else an Owner first.")


def require_not_last_owner(user):
    if is_owner(user) and count_active_owners(user.lab) <= 1:
        raise PermissionDenied("This is the last Owner. Make someone else an Owner first.")


def groups_in_lab(request):
    return Group.objects.filter(lab=request.user.lab)
