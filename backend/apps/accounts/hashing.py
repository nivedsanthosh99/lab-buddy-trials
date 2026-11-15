import hashlib
import hmac

from django.conf import settings


def hash_token(token: str) -> str:
    """Keyed hash for random tokens (invitations, recovery codes).

    The tokens are long and random, so a fast keyed hash is enough; a slow
    password hash would only make every check slower.
    """
    return hmac.new(settings.FIELD_ENCRYPTION_KEY.encode(), token.encode(), hashlib.sha256).hexdigest()
