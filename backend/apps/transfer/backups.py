"""A downloadable copy of the whole lab's data.

On SQLite the database is copied with ``VACUUM INTO``, which makes a
clean, consistent copy while the app keeps running. On Postgres a JSON dump is produced.
Restoring is done from the command line (``manage.py restore_backup``),
never from the browser.
"""

import tempfile
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.db import connection
from django.utils import timezone


def create_backup_file():
    """Returns (path, download_name). The caller deletes the file afterwards."""
    timestamp = timezone.now().strftime("%Y-%m-%d_%H%M")
    settings.BACKUP_DIR.mkdir(parents=True, exist_ok=True)

    if settings.USING_SQLITE:
        backup_path = Path(tempfile.mkdtemp(dir=settings.BACKUP_DIR)) / "backup.sqlite3"
        with connection.cursor() as cursor:
            cursor.execute("VACUUM INTO %s", [str(backup_path)])
        return backup_path, f"labfetch-backup-{timestamp}.sqlite3"

    json_dump = StringIO()
    call_command(
        "dumpdata", "--natural-foreign", "--exclude=contenttypes", "--exclude=sessions", stdout=json_dump
    )
    temporary_file = tempfile.NamedTemporaryFile(
        dir=settings.BACKUP_DIR, suffix=".json", delete=False, mode="w"
    )
    with temporary_file:
        temporary_file.write(json_dump.getvalue())
    return Path(temporary_file.name), f"labfetch-backup-{timestamp}.json"
