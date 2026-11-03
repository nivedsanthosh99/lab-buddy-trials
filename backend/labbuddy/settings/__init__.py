"""
Lab Buddy settings.

Every setting has a safe default, so the app starts with zero configuration.
The settings are split by topic to keep each file short:

    paths.py     where data lives on disk
    base.py      apps, middleware, templates, static files
    database.py  SQLite by default, Postgres through DATABASE_URL
    security.py  secret keys, cookies, headers, passwords
    api.py       Django REST Framework, throttling, caches
"""

from .api import *  # noqa: F401,F403
from .base import *  # noqa: F401,F403
from .database import *  # noqa: F401,F403
from .paths import *  # noqa: F401,F403
from .security import *  # noqa: F401,F403
