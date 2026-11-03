"""Works out what one user may do, once per request.

A user's permissions are the combination of every grant given to them
directly or to any group they are in. A grant given to a group also
applies to members of its subgroups. There are no "deny" rules.

Storage locations use a materialised path such as ``/4/17/52/``. A grant
on node 17 covers every node whose path starts with ``/4/17/``, so checking
access to anything inside it is a simple prefix match.
"""

from dataclasses import dataclass, field

from django.db.models import Q

from apps.access.models import Grant, Group, Membership
from apps.storage.models import StorageNode

NOTHING = Q(pk__in=[])


@dataclass(frozen=True)
class ScopedGrant:
    permission_codes: frozenset
    scope_type: str
    storage_paths: tuple = ()
    item_type_id: int | None = None


@dataclass
class AccessProfile:
    user: object
    group_ids: frozenset = frozenset()
    scoped_grants: list = field(default_factory=list)

    # --- Questions about the whole lab --------------------------------------

    @property
    def lab_wide_permissions(self):
        return {
            code
            for grant in self.scoped_grants
            if grant.scope_type == Grant.SCOPE_LAB
            for code in grant.permission_codes
        }

    @property
    def permissions_anywhere(self):
        """Every permission the user has on at least one scope (used to show menus)."""
        return {code for grant in self.scoped_grants for code in grant.permission_codes}

    def has_lab_permission(self, code):
        return code in self.lab_wide_permissions

    @property
    def can_see_private(self):
        return self.has_lab_permission("admin.view_private")

    # --- Questions about one place or item -----------------------------------

    def can_on_storage_path(self, code, storage_path):
        for grant in self.grants_with(code):
            if grant.scope_type == Grant.SCOPE_LAB:
                return True
            if storage_path and any(storage_path.startswith(path) for path in grant.storage_paths):
                return True
        return False

    def can_on_item(self, code, item):
        storage_path = item.storage_node.path if item.storage_node_id else None
        return self.can_on_placed_item(code, storage_path=storage_path, item_type_id=item.item_type_id)

    def can_on_placed_item(self, code, *, storage_path, item_type_id):
        """For checks before an item exists, e.g. "may I add a plasmid to this box?"."""
        if self.can_on_storage_path(code, storage_path):
            return True
        return any(
            grant.scope_type == Grant.SCOPE_ITEM_TYPE and grant.item_type_id == item_type_id
            for grant in self.grants_with(code)
        )

    def visibility_allows(self, record):
        """Can this user see a record (item or storage node) given its visibility?"""
        if self.can_see_private:
            return True
        return self.visibility_allows_without_admin_override(record)

    def visibility_allows_without_admin_override(self, record):
        if record.visibility == "organization":
            return True
        if record.owner_id == self.user.pk:
            return True
        if record.visibility == "groups":
            visible_group_ids = {group.pk for group in record.visible_groups.all()}
            return bool(visible_group_ids & self.group_ids)
        return False

    # --- Database filters ------------------------------------------------------

    def grants_with(self, code):
        return [grant for grant in self.scoped_grants if code in grant.permission_codes]

    def storage_scope_filter(self, code, path_field="path"):
        """A filter matching storage nodes (or items via ``storage_node__path``) the user may act on."""
        matching_filter = NOTHING
        for grant in self.grants_with(code):
            if grant.scope_type == Grant.SCOPE_LAB:
                return Q()
            for storage_path in grant.storage_paths:
                matching_filter |= Q(**{f"{path_field}__startswith": storage_path})
        return matching_filter

    def item_scope_filter(self, code):
        matching_filter = self.storage_scope_filter(code, path_field="storage_node__path")
        if matching_filter == Q():
            return matching_filter
        item_type_ids = [
            grant.item_type_id
            for grant in self.grants_with(code)
            if grant.scope_type == Grant.SCOPE_ITEM_TYPE
        ]
        if item_type_ids:
            matching_filter |= Q(item_type_id__in=item_type_ids)
        if code == "items.view":
            # People can always see the items they own.
            matching_filter |= Q(owner=self.user)
        return matching_filter

    def visibility_filter(self):
        if self.can_see_private:
            return Q()
        return (
            Q(visibility="organization")
            | Q(owner=self.user)
            | Q(visibility="groups", visible_groups__in=self.group_ids)
        )


def build_access_profile(user):
    if not user.is_authenticated or not user.is_active:
        return AccessProfile(user=user)

    group_ids = groups_including_ancestors(user)
    grants = (
        Grant.objects.filter(lab=user.lab)
        .filter(Q(user=user) | Q(group_id__in=group_ids))
        .select_related("scope_storage_node")
        .prefetch_related("role__role_permissions")
    )
    return AccessProfile(
        user=user,
        group_ids=frozenset(group_ids),
        scoped_grants=[describe_grant(grant) for grant in grants],
    )


def groups_including_ancestors(user):
    direct_group_ids = set(Membership.objects.filter(user=user).values_list("group_id", flat=True))
    parent_by_group_id = dict(Group.objects.filter(lab=user.lab).values_list("id", "parent_id"))
    all_group_ids = set()
    for group_id in direct_group_ids:
        current_group_id = group_id
        while current_group_id is not None and current_group_id not in all_group_ids:
            all_group_ids.add(current_group_id)
            current_group_id = parent_by_group_id.get(current_group_id)
    return all_group_ids


def describe_grant(grant):
    permission_codes = frozenset(grant.role.permission_codes)
    if grant.scope_type == Grant.SCOPE_STORAGE_NODE:
        return ScopedGrant(permission_codes, grant.scope_type, storage_paths=(grant.scope_storage_node.path,))
    if grant.scope_type == Grant.SCOPE_GROUP_STORAGE:
        return ScopedGrant(
            permission_codes, grant.scope_type, storage_paths=group_storage_paths(grant.scope_group)
        )
    if grant.scope_type == Grant.SCOPE_ITEM_TYPE:
        return ScopedGrant(permission_codes, grant.scope_type, item_type_id=grant.scope_item_type_id)
    return ScopedGrant(permission_codes, Grant.SCOPE_LAB)


def group_storage_paths(group):
    """Paths of the storage owned by a group or any of its subgroups."""
    group_ids = {group.pk}
    newly_found_ids = {group.pk}
    while newly_found_ids:
        newly_found_ids = (
            set(Group.objects.filter(parent_id__in=newly_found_ids).values_list("id", flat=True)) - group_ids
        )
        group_ids |= newly_found_ids
    owned_paths = StorageNode.objects.filter(owner_group_id__in=group_ids).values_list("path", flat=True)
    return tuple(owned_paths)
