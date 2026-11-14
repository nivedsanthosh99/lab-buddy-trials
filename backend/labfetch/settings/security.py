"""Secret keys, allowed hosts, cookies, security headers and passwords."""

from urllib.parse import urlparse

from .base import APP_URL, EXTRA_ALLOWED_HOSTS, RUNNING_ON_RENDER
from .environment import read_bool, read_text
from .paths import SECRETS_DIR
from .secret_files import read_or_create_secret

DEBUG = read_bool("LABFETCH_DEBUG", default=False)

SECRET_KEY = read_text("SECRET_KEY") or read_or_create_secret(SECRETS_DIR, "secret_key")

# Used to encrypt authenticator-app secrets in the database. It is separate
# from SECRET_KEY so that rotating SECRET_KEY doesn't lock everyone out.
FIELD_ENCRYPTION_KEY = read_text("FIELD_ENCRYPTION_KEY") or read_or_create_secret(
    SECRETS_DIR, "field_encryption_key"
)

# --- Hosts --------------------------------------------------------------
app_host = urlparse(APP_URL).hostname if APP_URL else None
configured_hosts = [host for host in [app_host, *EXTRA_ALLOWED_HOSTS] if host]

if configured_hosts:
    ALLOWED_HOSTS = [*configured_hosts, "localhost", "127.0.0.1"]
else:
    # Zero-configuration installs don't know their own address yet.
    # Set APP_URL (recommended) or ALLOWED_HOSTS to lock this down.
    ALLOWED_HOSTS = ["*"]

CSRF_TRUSTED_ORIGINS = [APP_URL.rstrip("/")] if APP_URL else []

# --- HTTPS --------------------------------------------------------------
SERVED_OVER_HTTPS = read_bool("LABFETCH_HTTPS", default=APP_URL.startswith("https://"))

# Render's proxy always sets X-Forwarded-Proto, so it's trusted there by default.
if read_bool("LABFETCH_BEHIND_PROXY", default=RUNNING_ON_RENDER):
    # Only trust this header when a proxy you control always sets it.
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

SECURE_SSL_REDIRECT = SERVED_OVER_HTTPS and read_bool("LABFETCH_REDIRECT_TO_HTTPS", True)
SECURE_REDIRECT_EXEMPT = [r"^health/?$"]
SECURE_HSTS_SECONDS = 60 * 60 * 24 * 365 if SERVED_OVER_HTTPS else 0
SECURE_HSTS_INCLUDE_SUBDOMAINS = False
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"

# --- Cookies and sessions -------------------------------------------------
SESSION_COOKIE_NAME = "labfetch_session"
SESSION_COOKIE_SECURE = SERVED_OVER_HTTPS
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_AGE = 60 * 60 * 12  # 12 hours, a long working day at the bench.
SESSION_SAVE_EVERY_REQUEST = True  # The 12 hours restart with every request.

CSRF_COOKIE_NAME = "labfetch_csrftoken"
CSRF_COOKIE_SECURE = SERVED_OVER_HTTPS
CSRF_COOKIE_HTTPONLY = False  # The React app must read it to send the X-CSRFToken header.
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_HEADER_NAME = "HTTP_X_CSRFTOKEN"

# --- Passwords ------------------------------------------------------------
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 12},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# --- Two-factor login -----------------------------------------------------
# New labs require an authenticator app for everyone. Admins can change
# this in the lab settings; this value is only the default for a new lab.
REQUIRE_TWO_FACTOR_BY_DEFAULT = read_bool("LABFETCH_REQUIRE_TWO_FACTOR", default=True)

# --- First-run setup --------------------------------------------------------
# Optional. If set, the first-run setup screen asks for this phrase, so only
# the person installing LabFetch can create the owner account.
SETUP_TOKEN = read_text("LABFETCH_SETUP_TOKEN")

# --- Demo mode --------------------------------------------------------------
# ON BY DEFAULT for now, while LabFetch is being tried out: an empty install
# fills itself with a demo lab and an owner who signs in as admin / admin,
# and every page shows a warning. Anyone who can reach the app can sign in.
# Set LABFETCH_DEMO_MODE=false before keeping real lab data.
DEMO_MODE = read_bool("LABFETCH_DEMO_MODE", default=True)
