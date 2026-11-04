"""Fills an empty install with a realistic demo lab.

    python manage.py load_demo_data                    # owner demo@example.org, random password (printed)
    python manage.py load_demo_data --admin-login      # owner "admin", password "admin"
    python manage.py load_demo_data --if-empty ...     # do nothing if a lab already exists

With LABFETCH_DEMO_MODE=true the container runs it with --admin-login
--if-empty on every start, so a fresh database is ready to use at once.
The admin/admin login is for trying LabFetch out only: anyone who can reach
the app can sign in with it.
"""

import secrets

from django.core.management.base import BaseCommand, CommandError

from apps.core.demo.build import build_demo_lab
from apps.core.models import Lab
from apps.items.models import Item

DEMO_LOGIN = "admin"
DEMO_PASSWORD = "admin"  # noqa: S105  Deliberately simple: demo mode only, and the app warns on every page.


class Command(BaseCommand):
    help = "Creates a demo lab with people, freezers, boxes and items."

    def add_arguments(self, parser):
        parser.add_argument(
            "--admin-login", action="store_true", help='Owner signs in as "admin" with password "admin".'
        )
        parser.add_argument(
            "--if-empty", action="store_true", help="Quietly skip if LabFetch is already set up."
        )

    def handle(self, *args, **options):
        if Lab.objects.exists():
            if options["if_empty"]:
                self.stdout.write("LabFetch already has a lab; demo data not added.")
                return
            raise CommandError("LabFetch is already set up; demo data is only for a fresh install.")

        if options["admin_login"]:
            login, password = DEMO_LOGIN, DEMO_PASSWORD
        else:
            login, password = "demo@example.org", secrets.token_urlsafe(12)
        lab, _ = build_demo_lab(owner_login=login, owner_password=password)

        items = Item.objects.filter(lab=lab).count()
        self.stdout.write(self.style.SUCCESS(f"Demo lab “{lab.name}” created with {items} items."))
        self.stdout.write(f"Sign in as {login} with password: {password}")
        self.stdout.write(self.style.WARNING("This is a demo login. Don't use it for real lab data."))
