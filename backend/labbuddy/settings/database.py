"""Database: SQLite in the data folder by default, Postgres via DATABASE_URL."""

import dj_database_url

from .environment import read_text
from .paths import DATA_DIR

database_url = read_text("DATABASE_URL")

if database_url:
    DATABASES = {"default": dj_database_url.parse(database_url, conn_max_age=60)}
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": DATA_DIR / "labbuddy.sqlite3",
            "OPTIONS": {
                # WAL mode lets readers and one writer work at the same time.
                "init_command": (
                    "PRAGMA journal_mode=WAL;"
                    "PRAGMA synchronous=NORMAL;"
                    "PRAGMA foreign_keys=ON;"
                    "PRAGMA busy_timeout=5000;"
                ),
                "transaction_mode": "IMMEDIATE",
            },
        }
    }

USING_SQLITE = DATABASES["default"]["ENGINE"].endswith("sqlite3")
