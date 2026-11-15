"""Apps, middleware, templates and static files."""

from .environment import read_bool, read_list, read_text
from .paths import BACKEND_DIR, FRONTEND_BUILD_DIR

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.staticfiles",
    "rest_framework",
    "apps.core",
    "apps.accounts",
    "apps.access",
    "apps.storage",
    "apps.items",
    "apps.history",
    "apps.scanning",
    "apps.labels",
    "apps.transfer",
    "apps.dashboard",
]
# The Django admin site is left out on purpose: it has its own login page
# that would bypass two-factor authentication. LabFetch has its own admin UI.

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "apps.core.middleware.SecurityHeadersMiddleware",
    # Before anything that checks the Host header (see HealthCheckMiddleware).
    "apps.core.middleware.HealthCheckMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "labfetch.urls"
WSGI_APPLICATION = "labfetch.wsgi.application"
AUTH_USER_MODEL = "accounts.User"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [FRONTEND_BUILD_DIR],
        "APP_DIRS": True,
        "OPTIONS": {"context_processors": ["django.template.context_processors.request"]},
    }
]

LANGUAGE_CODE = read_text("LABFETCH_LANGUAGE", "en")
TIME_ZONE = read_text("LABFETCH_TIME_ZONE", "UTC")
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BACKEND_DIR / "static_collected"
STATICFILES_DIRS = [FRONTEND_BUILD_DIR] if FRONTEND_BUILD_DIR.exists() else []
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedStaticFilesStorage"},
}
# Vite puts hashed files in /assets/. Serve them from the site root as well.
WHITENOISE_ROOT = FRONTEND_BUILD_DIR if FRONTEND_BUILD_DIR.exists() else None

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"stdout": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["stdout"], "level": read_text("LABFETCH_LOG_LEVEL", "INFO")},
}

# Uploads (imports, attachments) are capped so one request can't fill the disk.
DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024
DATA_UPLOAD_MAX_NUMBER_FIELDS = 2000

# Render sets RENDER=true and RENDER_EXTERNAL_URL (https://name.onrender.com)
# on every service, so a Render install knows its own address without setup.
RUNNING_ON_RENDER = read_bool("RENDER", default=False)
APP_URL = read_text("APP_URL", "") or (read_text("RENDER_EXTERNAL_URL", "") if RUNNING_ON_RENDER else "")
EXTRA_ALLOWED_HOSTS = read_list("ALLOWED_HOSTS")
