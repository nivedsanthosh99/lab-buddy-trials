"""Creates a new lab with its owner and sensible starting content."""

from django.db import connection, transaction

from apps.access.built_in_roles import create_built_in_roles, give_owner_role
from apps.accounts.models import User
from apps.core.errors import LabBuddyError
from apps.core.models import Lab
from apps.history.recording import record_event
from apps.items.presets import create_preset_item_types
from apps.labels.built_in_templates import create_built_in_label_templates


@transaction.atomic
def create_lab_with_owner(*, lab_name, owner_email, owner_display_name, owner_password):
    lock_lab_table_until_done()
    if Lab.objects.exists():
        raise LabBuddyError("This Lab Buddy is already set up.", code="already_set_up")

    lab = Lab.objects.create(name=lab_name)
    owner = User.objects.create_user(
        email=owner_email,
        password=owner_password,
        display_name=owner_display_name,
        lab=lab,
    )
    create_built_in_roles(lab)
    give_owner_role(lab, owner)
    create_preset_item_types(lab)
    create_built_in_label_templates(lab)

    record_event(lab=lab, actor=owner, kind="lab.created", summary=f"Set up lab “{lab_name}”")
    return lab, owner


def lock_lab_table_until_done():
    """Makes sure two people pressing "Create lab" at once can't both become owner.

    SQLite already lets only one write transaction run at a time (the
    database is opened in IMMEDIATE mode). On Postgres the lab table is
    locked until this transaction ends, so the second request waits, then
    sees the lab exists and is refused.
    """
    if connection.vendor == "postgresql":
        with connection.cursor() as cursor:
            cursor.execute("LOCK TABLE core_lab IN EXCLUSIVE MODE")
