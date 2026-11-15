"""Gives the new "manage item types" permission to the built-in roles that should have it.

Owner, Admin, Group lead and Technician get it, in labs that already exist.
Custom roles are left alone; admins can add it to them on the Roles page.
"""

from django.db import migrations

ROLES_THAT_MANAGE_ITEM_TYPES = ["owner", "admin", "group_lead", "technician"]


def add_permission(apps, schema_editor):
    Role = apps.get_model("access", "Role")
    RolePermission = apps.get_model("access", "RolePermission")
    roles = Role.objects.filter(built_in_key__in=ROLES_THAT_MANAGE_ITEM_TYPES)
    RolePermission.objects.bulk_create(
        [RolePermission(role=role, code="items.manage_types") for role in roles], ignore_conflicts=True
    )


def remove_permission(apps, schema_editor):
    apps.get_model("access", "RolePermission").objects.filter(code="items.manage_types").delete()


class Migration(migrations.Migration):
    dependencies = [("access", "0002_initial")]
    operations = [migrations.RunPython(add_permission, remove_permission)]
