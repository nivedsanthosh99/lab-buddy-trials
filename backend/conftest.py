"""Shared test helpers: a lab, people with roles, and signed-in API clients."""

import pytest
from rest_framework.test import APIClient

from apps.access.models import Grant, Group, Membership, Role
from apps.accounts.models import User
from apps.core.lab_setup import create_lab_with_owner
from apps.storage.tree_changes import create_storage_node

STRONG_PASSWORD = "correct horse battery staple 42"


@pytest.fixture(autouse=True)
def separate_data_folder(tmp_path, settings):
    settings.SECRETS_DIR = tmp_path / "secrets"
    settings.BACKUP_DIR = tmp_path / "backups"


@pytest.fixture(autouse=True)
def memory_cache(settings):
    # Production uses a database table for the cache; tests use memory so
    # throttles and lockouts start fresh in every test.
    settings.CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    from django.core.cache import cache

    cache.clear()


@pytest.fixture
def lab_and_owner(db):
    lab, owner = create_lab_with_owner(
        lab_name="Test Lab",
        owner_email="owner@example.org",
        owner_display_name="Olive Owner",
        owner_password=STRONG_PASSWORD,
    )
    # Most tests are about permissions, not the sign-in steps, so the
    # authenticator-app requirement is off unless a test turns it on.
    lab.require_two_factor = False
    lab.save()
    return lab, owner


@pytest.fixture
def lab(lab_and_owner):
    return lab_and_owner[0]


@pytest.fixture
def owner(lab_and_owner):
    return lab_and_owner[1]


@pytest.fixture
def make_person(lab):
    def make(display_name, role_key=None, scope_node=None, groups=()):
        person = User.objects.create_user(
            email=f"{display_name.lower().replace(' ', '.')}@example.org",
            password=STRONG_PASSWORD,
            display_name=display_name,
            lab=lab,
        )
        if role_key:
            give_role(lab, person, role_key, scope_node)
        for group in groups:
            Membership.objects.create(user=person, group=group)
        return person

    return make


def give_role(lab, principal, role_key, scope_node=None, group=False):
    role = Role.objects.get(lab=lab, built_in_key=role_key)
    principal_field = {"group": principal} if group else {"user": principal}
    if scope_node is None:
        return Grant.objects.create(lab=lab, role=role, scope_type=Grant.SCOPE_LAB, **principal_field)
    return Grant.objects.create(
        lab=lab,
        role=role,
        scope_type=Grant.SCOPE_STORAGE_NODE,
        scope_storage_node=scope_node,
        **principal_field,
    )


@pytest.fixture
def make_group(lab):
    def make(name, parent=None):
        return Group.objects.create(lab=lab, name=name, parent=parent)

    return make


@pytest.fixture
def client_for():
    """An API client signed in as the given person (two-factor already done)."""

    def make(person):
        client = APIClient(enforce_csrf_checks=False)
        client.force_login(person)
        return client

    return make


@pytest.fixture
def freezer_with_box(lab, owner):
    freezer = create_storage_node(lab=lab, actor=owner, name="Freezer 1", kind="freezer")
    rack = create_storage_node(lab=lab, actor=owner, parent=freezer, name="Rack A", kind="rack")
    box = create_storage_node(lab=lab, actor=owner, parent=rack, name="Box 1", kind="box", rows=9, columns=9)
    return freezer, rack, box
