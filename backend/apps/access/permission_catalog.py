"""The fixed list of permissions. Roles are named sets of these codes."""

PERMISSIONS = {
    # Items
    "items.view": "See items",
    "items.add": "Add items",
    "items.edit_own": "Edit their own items",
    "items.edit_any": "Edit anyone's items",
    "items.use": "Take out, put back and use items",
    "items.move": "Move items",
    "items.dispose": "Dispose of items and move them to the trash",
    "items.restore": "Restore items from the trash",
    "items.manage_types": "Add and change item types and their extra fields",
    # Storage
    "storage.view": "See freezers, racks and boxes",
    "storage.edit_containers": "Add and edit boxes and pouches",
    "storage.edit_units": "Add and edit freezers, fridges, racks and shelves",
    # Labels
    "labels.print": "Print labels",
    "labels.edit_templates": "Create and edit label templates",
    # Data
    "data.import": "Import from spreadsheets",
    "data.export": "Export to CSV",
    "data.bulk_edit": "Edit many items at once",
    # People
    "people.invite": "Invite people",
    "people.manage_groups": "Manage groups",
    "people.assign_roles": "Give roles to people and groups",
    # Admin
    "admin.manage_roles": "Create and edit roles",
    "admin.lab_settings": "Change lab settings",
    "admin.view_audit_log": "See the audit log",
    "admin.backups": "Download backups",
    "admin.view_private": "See private items in an emergency (always logged)",
}

ALL_PERMISSION_CODES = frozenset(PERMISSIONS)

# Permissions that only make sense for the whole lab, never for one box.
# Item types are shared by the whole lab, so managing them is lab-wide too.
LAB_ONLY_PERMISSIONS = frozenset(
    code for code in PERMISSIONS if code.startswith(("people.", "admin.", "data."))
) | {"items.manage_types"}
