"""The eight roles every lab starts with. Admins can copy and change them."""

from apps.access.models import Grant, Role, RolePermission
from apps.access.permission_catalog import ALL_PERMISSION_CODES

VIEW_ONLY = {"items.view", "storage.view"}
BENCH_WORK = VIEW_ONLY | {"items.use", "items.move", "labels.print"}

BUILT_IN_ROLES = {
    "owner": {
        "name": "Owner",
        "description": "Everything. Can't be locked out.",
        "permissions": ALL_PERMISSION_CODES,
    },
    "admin": {
        "name": "Admin",
        "description": "Lab manager: everything except deleting the lab.",
        "permissions": ALL_PERMISSION_CODES,
    },
    "group_lead": {
        "name": "Group lead",
        "description": "Manages their own groups and the storage under them.",
        "permissions": BENCH_WORK
        | {
            "items.add",
            "items.edit_own",
            "items.edit_any",
            "items.dispose",
            "items.restore",
            "items.manage_types",
            "storage.edit_containers",
            "storage.edit_units",
            "labels.edit_templates",
            "data.import",
            "data.export",
            "data.bulk_edit",
            "people.manage_groups",
        },
    },
    "researcher": {
        "name": "Researcher",
        "description": "Adds, uses, moves and edits their own items; prints and imports.",
        "permissions": BENCH_WORK
        | {
            "items.add",
            "items.edit_own",
            "items.dispose",
            "storage.edit_containers",
            "data.import",
            "data.export",
        },
    },
    "trainee": {
        "name": "Trainee",
        "description": "Adds and uses items; edits their own. Can't dispose or edit others' items.",
        "permissions": BENCH_WORK | {"items.add", "items.edit_own"},
    },
    "technician": {
        "name": "Technician",
        "description": "Manages storage and labels; edits any item. No people management.",
        "permissions": BENCH_WORK
        | {
            "items.add",
            "items.edit_own",
            "items.edit_any",
            "items.dispose",
            "items.restore",
            "items.manage_types",
            "storage.edit_containers",
            "storage.edit_units",
            "labels.edit_templates",
            "data.import",
            "data.export",
            "data.bulk_edit",
        },
    },
    "viewer": {
        "name": "Viewer",
        "description": "Read only.",
        "permissions": VIEW_ONLY,
    },
    "scanner_kiosk": {
        "name": "Scanner / kiosk",
        "description": "For a shared tablet by the freezer: scan, take and put back.",
        "permissions": VIEW_ONLY | {"items.use"},
    },
}


def create_built_in_roles(lab):
    for role_key, role_definition in BUILT_IN_ROLES.items():
        role, _ = Role.objects.get_or_create(
            lab=lab,
            built_in_key=role_key,
            defaults={"name": role_definition["name"], "description": role_definition["description"]},
        )
        RolePermission.objects.bulk_create(
            [RolePermission(role=role, code=code) for code in sorted(role_definition["permissions"])],
            ignore_conflicts=True,
        )


def give_owner_role(lab, user):
    owner_role = Role.objects.get(lab=lab, built_in_key="owner")
    return Grant.objects.create(lab=lab, user=user, role=owner_role, scope_type=Grant.SCOPE_LAB)
