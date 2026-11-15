"""Turns a demo lab into a real one: the admin / admin owner gets a real login.

    python manage.py claim_demo_lab --email you@your-lab.org

The new password is asked for (or read from LABFETCH_NEW_OWNER_PASSWORD) and
must pass the normal password rules. The authenticator app is required
again, so the owner sets one up at their next sign-in. Run it before
switching LABFETCH_DEMO_MODE off on a database you want to keep.
"""

import getpass
import os

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.accounts.models import User
from apps.core.demo.credentials import DEMO_LOGIN


class Command(BaseCommand):
    help = "Gives a demo lab's admin / admin owner a real email and password, and requires an authenticator app."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True, help="The owner's real email address, used to sign in.")

    def handle(self, *args, **options):
        owner = User.objects.filter(email__iexact=DEMO_LOGIN).select_related("lab").first()
        if owner is None:
            raise CommandError("There's no demo login (admin) here; nothing to claim.")
        email = options["email"].strip().lower()
        if "@" not in email:
            raise CommandError("Give a real email address.")
        if User.objects.filter(email__iexact=email).exclude(pk=owner.pk).exists():
            raise CommandError(f"{email} is already used by someone else in LabFetch.")

        password = os.environ.get("LABFETCH_NEW_OWNER_PASSWORD") or self.ask_for_password()
        owner.email = email
        try:
            validate_password(password, owner)
        except ValidationError as problems:
            raise CommandError(" ".join(problems.messages)) from None

        with transaction.atomic():
            owner.set_password(password)
            owner.save(update_fields=["email", "password"])
            owner.lab.require_two_factor = True
            owner.lab.save(update_fields=["require_two_factor"])
        self.stdout.write(self.style.SUCCESS(f"Done. The owner now signs in as {email}."))
        self.stdout.write("An authenticator app is required again; they'll set one up at their next sign-in.")
        self.stdout.write("You can now set LABFETCH_DEMO_MODE=false.")

    def ask_for_password(self):
        first = getpass.getpass("New password (at least 12 characters): ")
        if first != getpass.getpass("The same again: "):
            raise CommandError("The two passwords didn't match.")
        return first
