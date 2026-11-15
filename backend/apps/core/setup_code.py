"""An optional token for the first-run setup screen.

By default the first person to open a new install creates the lab and
becomes its owner, with nothing extra to type.

If an install is reachable from the internet before its owner opens it,
someone else could get there first. To prevent that, set the environment
variable LABFETCH_SETUP_TOKEN to any secret phrase; the setup screen then
asks for it. Once the lab exists, the token no longer does anything.
"""

import hmac

from django.conf import settings


def setup_token_is_required():
    return bool(settings.SETUP_TOKEN)


def setup_token_matches(entered_token):
    if not setup_token_is_required():
        return True
    return hmac.compare_digest((entered_token or "").strip().encode(), settings.SETUP_TOKEN.encode())
