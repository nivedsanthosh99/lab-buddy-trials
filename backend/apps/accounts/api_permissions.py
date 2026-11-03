from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission


class IsSignedInWithTwoFactor(BasePermission):
    """The default for every API view.

    The user must be signed in and active. If their lab requires an
    authenticator app and they haven't set one up yet (for example because
    an admin switched the requirement on later), every request is refused
    until they do.
    """

    message = "Please sign in."

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        if user.lab.require_two_factor and not user.has_two_factor:
            raise PermissionDenied(
                detail="Set up an authenticator app to keep using Lab Buddy.",
                code="two_factor_enrollment_required",
            )
        return True
