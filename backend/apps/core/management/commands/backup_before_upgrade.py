"""Copies the SQLite database into the backups folder before migrations run.

The Docker image runs this on every start, so an upgrade can always be undone.
Only the 10 newest automatic copies are kept.
"""

import sqlite3

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

COPIES_TO_KEEP = 10


class Command(BaseCommand):
    help = "Backs up the SQLite database before an upgrade."

    def handle(self, *args, **options):
        if not settings.USING_SQLITE:
            return
        database_path = settings.DATABASES["default"]["NAME"]
        if not database_path.exists():
            return

        settings.BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        backup_path = settings.BACKUP_DIR / f"before-start-{timezone.now():%Y-%m-%d_%H%M%S}.sqlite3"
        with sqlite3.connect(database_path) as source, sqlite3.connect(backup_path) as destination:
            source.backup(destination)
        self.stdout.write(f"Saved a copy of the database to {backup_path}")

        automatic_copies = sorted(settings.BACKUP_DIR.glob("before-start-*.sqlite3"))
        for old_copy in automatic_copies[:-COPIES_TO_KEEP]:
            old_copy.unlink()
