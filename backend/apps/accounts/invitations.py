import secrets
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.accounts.hashing import hash_token
from apps.accounts.models import Invitation

INVITATION_LIFETIME = timedelta(days=7)


def create_invitation(*, user, created_by):
    """Returns the plain token. It is shown to the admin once and never stored."""
    Invitation.objects.filter(user=user, used_at__isnull=True).delete()
    plain_token = secrets.token_urlsafe(32)
    Invitation.objects.create(
        user=user,
        token_hash=hash_token(plain_token),
        created_by=created_by,
        expires_at=timezone.now() + INVITATION_LIFETIME,
    )
    return plain_token


def find_usable_invitation(plain_token):
    invitation = (
        Invitation.objects.select_related("user", "user__lab")
        .filter(token_hash=hash_token(plain_token or ""))
        .first()
    )
    if invitation and invitation.is_usable and invitation.user.is_active:
        return invitation
    return None


@transaction.atomic
def accept_invitation(invitation, new_password):
    invitation.used_at = timezone.now()
    invitation.save(update_fields=["used_at"])
    user = invitation.user
    user.set_password(new_password)
    user.save(update_fields=["password"])
    return user
