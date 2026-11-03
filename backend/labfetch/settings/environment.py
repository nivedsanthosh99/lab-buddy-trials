"""Small helpers for reading settings from environment variables."""

import os


def read_text(name, default=""):
    return os.environ.get(name, default).strip()


def read_bool(name, default=False):
    raw_value = os.environ.get(name)
    if raw_value is None:
        return default
    return raw_value.strip().lower() in {"1", "true", "yes", "on"}


def read_list(name, default=()):
    raw_value = os.environ.get(name)
    if not raw_value:
        return list(default)
    return [part.strip() for part in raw_value.split(",") if part.strip()]
