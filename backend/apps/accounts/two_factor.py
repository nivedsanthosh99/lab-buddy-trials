"""Authenticator-app codes (TOTP, RFC 6238) and recovery codes."""

import io
import secrets
from datetime import timedelta

import pyotp
import qrcode
import qrcode.image.svg
from django.db import transaction
from django.utils import timezone

from apps.accounts.hashing import hash_token
from apps.accounts.models import RecoveryCode, TwoFactorDevice
from apps.accounts.secret_box import decrypt_text, encrypt_text

ISSUER_NAME = "Lab Buddy"
NUMBER_OF_RECOVERY_CODES = 10
# Accept the code from one step before or after now, for phones whose
# clocks are slightly off.
ALLOWED_CLOCK_DRIFT_STEPS = 1
UNFINISHED_SETUP_LIFETIME = timedelta(hours=1)


def start_enrollment(user, start_over=False):
    """Returns the secret for the QR code, creating one only if needed.

    The same unfinished secret is reused for up to an hour, so reloading the
    page (which phones often do when you switch to the authenticator app)
    shows the same QR code and the app's codes keep working.
    """
    unfinished_device = TwoFactorDevice.objects.filter(user=user, confirmed_at__isnull=True).first()
    still_fresh = (
        unfinished_device and timezone.now() - unfinished_device.created_at < UNFINISHED_SETUP_LIFETIME
    )
    if still_fresh and not start_over:
        return decrypt_text(unfinished_device.encrypted_secret)

    plain_secret = pyotp.random_base32()
    TwoFactorDevice.objects.filter(user=user).delete()
    TwoFactorDevice.objects.create(user=user, encrypted_secret=encrypt_text(plain_secret))
    return plain_secret


def describe_enrollment(user, plain_secret):
    setup_link = pyotp.TOTP(plain_secret).provisioning_uri(name=user.email, issuer_name=ISSUER_NAME)
    return {
        "secret": plain_secret,
        "setup_link": setup_link,
        "qr_code_svg": make_qr_code_svg(setup_link),
    }


def make_qr_code_svg(text):
    qr_image = qrcode.make(text, image_factory=qrcode.image.svg.SvgPathImage, box_size=10)
    svg_buffer = io.BytesIO()
    qr_image.save(svg_buffer)
    return svg_buffer.getvalue().decode()


def code_is_valid(device, entered_code):
    """Checks a 6-digit code and marks it as used so it can't be replayed."""
    cleaned_code = "".join(character for character in (entered_code or "") if character.isdigit())
    if len(cleaned_code) != 6:
        return False

    authenticator = pyotp.TOTP(decrypt_text(device.encrypted_secret))
    current_step = authenticator.timecode(timezone.now())

    for step_offset in range(-ALLOWED_CLOCK_DRIFT_STEPS, ALLOWED_CLOCK_DRIFT_STEPS + 1):
        candidate_step = current_step + step_offset
        expected_code = authenticator.generate_otp(candidate_step)
        if not secrets.compare_digest(expected_code, cleaned_code):
            continue
        # Only one request can claim a given step: the update matches only
        # while the stored step is still older than this one.
        claimed = TwoFactorDevice.objects.filter(pk=device.pk, last_used_time_step__lt=candidate_step).update(
            last_used_time_step=candidate_step
        )
        return claimed == 1
    return False


@transaction.atomic
def confirm_enrollment(device, entered_code):
    if not code_is_valid(device, entered_code):
        return None
    device.confirmed_at = timezone.now()
    device.save(update_fields=["confirmed_at"])
    return create_new_recovery_codes(device.user)


@transaction.atomic
def create_new_recovery_codes(user):
    """Replaces all recovery codes. The plain codes are only shown once."""
    RecoveryCode.objects.filter(user=user).delete()
    plain_codes = [make_recovery_code() for _ in range(NUMBER_OF_RECOVERY_CODES)]
    RecoveryCode.objects.bulk_create(
        RecoveryCode(user=user, code_hash=hash_token(normalise_recovery_code(code))) for code in plain_codes
    )
    return plain_codes


def make_recovery_code():
    # Example: "K7QM-2XRP-H4TD". Letters and digits that are easy to tell apart.
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    characters = "".join(secrets.choice(alphabet) for _ in range(12))
    return f"{characters[0:4]}-{characters[4:8]}-{characters[8:12]}"


def normalise_recovery_code(entered_code):
    return "".join(character for character in (entered_code or "").upper() if character.isalnum())


def use_recovery_code(user, entered_code):
    code_hash = hash_token(normalise_recovery_code(entered_code))
    marked_as_used = RecoveryCode.objects.filter(user=user, code_hash=code_hash, used_at__isnull=True).update(
        used_at=timezone.now()
    )
    return marked_as_used == 1


def remove_two_factor(user):
    TwoFactorDevice.objects.filter(user=user).delete()
    RecoveryCode.objects.filter(user=user).delete()
