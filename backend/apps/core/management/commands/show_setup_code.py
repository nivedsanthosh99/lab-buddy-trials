from django.core.management.base import BaseCommand

from apps.core.models import Lab
from apps.core.setup_code import announce_setup_code


class Command(BaseCommand):
    help = "Prints the one-time setup code, if Lab Buddy hasn't been set up yet."

    def handle(self, *args, **options):
        if Lab.objects.exists():
            return
        announce_setup_code()
