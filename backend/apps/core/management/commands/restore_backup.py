"""Restores a backup made with the "Full backup" button.

Stop the app first, then run:

    python manage.py restore_backup /path/to/labbuddy-backup.sqlite3

The current database is kept as a copy in the backups folder, so a restore
can itself be undone.
"""

import shutil
import sqlite3
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone


class Command(BaseCommand):
    help = "Replaces the database with a backup file (SQLite .sqlite3 or Postgres .json)."

    def add_arguments(self, parser):
        parser.add_argument("backup_file")

    def handle(self, *args, **options):
        backup_file = Path(options["backup_file"])
        if not backup_file.is_file():
            raise CommandError(f"No file at {backup_file}")

        if backup_file.suffix == ".json":
            call_command("loaddata", str(backup_file))
            self.stdout.write(self.style.SUCCESS("Backup loaded."))
            return

        if not settings.USING_SQLITE:
            raise CommandError("This install uses Postgres; restore a .json backup instead.")
        self.check_is_lab_buddy_database(backup_file)

        database_path = Path(settings.DATABASES["default"]["NAME"])
        settings.BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        safety_copy = settings.BACKUP_DIR / f"before-restore-{timezone.now():%Y-%m-%d_%H%M%S}.sqlite3"
        if database_path.exists():
            shutil.copy2(database_path, safety_copy)
            self.stdout.write(f"Current database saved to {safety_copy}")
        for leftover in [database_path.with_name(database_path.name + suffix) for suffix in ("-wal", "-shm")]:
            leftover.unlink(missing_ok=True)
        shutil.copy2(backup_file, database_path)
        call_command("migrate", verbosity=0)
        self.stdout.write(self.style.SUCCESS("Backup restored. Start Lab Buddy again."))

    def check_is_lab_buddy_database(self, backup_file):
        try:
            with sqlite3.connect(f"file:{backup_file}?mode=ro", uri=True) as connection:
                tables = {
                    row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")
                }
        except sqlite3.DatabaseError as error:
            raise CommandError("That file isn't a SQLite database.") from error
        if "items_item" not in tables:
            raise CommandError("That file isn't a Lab Buddy backup.")
