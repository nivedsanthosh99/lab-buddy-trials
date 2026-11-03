"""The one-time setup code that protects the first-run screen.

Until the first admin account exists, anyone who can reach the app could
claim it. To prevent that, a random setup code is printed to the server
log on start-up, and the setup screen asks for it. Only someone who can see
the server's logs (the person installing it) can finish setup.
"""

import hmac
import logging

from django.conf import settings

from labbuddy.settings.secret_files import read_or_create_secret

logger = logging.getLogger("labbuddy.setup")

SETUP_CODE_FILE_NAME = "setup_code"


def get_setup_code():
    full_secret = read_or_create_secret(settings.SECRETS_DIR, SETUP_CODE_FILE_NAME)
    # A short code is easier to copy from a log; 16 characters is still
    # far too many to guess, and the setup endpoint is rate limited.
    return full_secret[:16]


def setup_code_matches(entered_code):
    return hmac.compare_digest((entered_code or "").strip(), get_setup_code())


def forget_setup_code():
    (settings.SECRETS_DIR / SETUP_CODE_FILE_NAME).unlink(missing_ok=True)


def announce_setup_code():
    logger.warning(
        "\n\n  Lab Buddy is not set up yet.\n"
        "  Open the app in your browser and enter this setup code: %s\n\n",
        get_setup_code(),
    )
