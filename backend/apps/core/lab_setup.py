"""Creates a new lab with its owner and sensible starting content."""

from django.db import transaction

from apps.access.built_in_roles import create_built_in_roles, give_owner_role
from apps.accounts.models import User
from apps.core.errors import LabBuddyError
from apps.core.models import Lab
from apps.history.recording import record_event
from apps.items.presets import create_preset_item_types
from apps.labels.built_in_templates import create_built_in_label_templates


@transaction.atomic
def create_lab_with_owner(*, lab_name, owner_email, owner_display_name, owner_password):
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
