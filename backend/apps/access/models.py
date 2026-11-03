from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from apps.core.models import LabScopedModel

MAXIMUM_GROUP_DEPTH = 3  # A group plus two levels of subgroups, e.g. Lab → Project → Team.


class Group(LabScopedModel):
    """People who share access. A group can sit inside another group."""

    parent = models.ForeignKey(
        "self", on_delete=models.CASCADE, null=True, blank=True, related_name="subgroups"
    )
    name = models.CharField(max_length=150)
    description = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["lab", "parent", "name"], name="unique_group_name_per_parent")
        ]

    def __str__(self):
        return self.name

    def ancestors(self):
        """This group's parents, closest first."""
        found_ancestors = []
        current_group = self.parent
        while current_group is not None:
            found_ancestors.append(current_group)
            current_group = current_group.parent
        return found_ancestors

    def clean(self):
        if self.parent is None:
            return
        if self.parent.lab_id != self.lab_id:
            raise ValidationError({"parent": "That group belongs to another lab."})
        ancestors = self.parent.ancestors()
        if self.pk and (self.parent_id == self.pk or any(group.pk == self.pk for group in ancestors)):
            raise ValidationError({"parent": "A group can't be inside itself."})
        if len(ancestors) + 2 > MAXIMUM_GROUP_DEPTH:
            raise ValidationError({"parent": "Groups can only be nested two levels deep."})


class Membership(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships")
    group = models.ForeignKey(Group, on_delete=models.CASCADE, related_name="memberships")
    is_group_admin = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "group"], name="unique_membership")]


class Role(LabScopedModel):
    """A named set of permissions, such as Researcher or Viewer."""

    name = models.CharField(max_length=100)
    description = models.CharField(max_length=500, blank=True)
    # Set for the roles Lab Buddy ships with, e.g. "owner". Empty for custom roles.
    built_in_key = models.CharField(max_length=40, blank=True)

    class Meta:
        ordering = ["name"]
        constraints = [models.UniqueConstraint(fields=["lab", "name"], name="unique_role_name")]

    def __str__(self):
        return self.name

    @property
    def permission_codes(self):
        return {role_permission.code for role_permission in self.role_permissions.all()}


class RolePermission(models.Model):
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name="role_permissions")
    code = models.CharField(max_length=60)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["role", "code"], name="unique_role_permission")]


class Grant(LabScopedModel):
    """Gives a role to a user or a group, on a scope.

    Scopes:
        lab           everywhere in the lab
        storage_node  one freezer, rack or box, and everything inside it
        group_storage all storage owned by a group
        item_type     every item of one type (e.g. Chemicals)
    """

    SCOPE_LAB = "lab"
    SCOPE_STORAGE_NODE = "storage_node"
    SCOPE_GROUP_STORAGE = "group_storage"
    SCOPE_ITEM_TYPE = "item_type"
    SCOPE_CHOICES = [
        (SCOPE_LAB, "Whole lab"),
        (SCOPE_STORAGE_NODE, "A storage location"),
        (SCOPE_GROUP_STORAGE, "A group's storage"),
        (SCOPE_ITEM_TYPE, "An item type"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name="grants"
    )
    group = models.ForeignKey(Group, on_delete=models.CASCADE, null=True, blank=True, related_name="grants")
    role = models.ForeignKey(Role, on_delete=models.PROTECT, related_name="grants")
    scope_type = models.CharField(max_length=20, choices=SCOPE_CHOICES, default=SCOPE_LAB)
    scope_storage_node = models.ForeignKey(
        "storage.StorageNode", on_delete=models.CASCADE, null=True, blank=True, related_name="grants"
    )
    scope_group = models.ForeignKey(
        Group, on_delete=models.CASCADE, null=True, blank=True, related_name="storage_grants"
    )
    scope_item_type = models.ForeignKey(
        "items.ItemType", on_delete=models.CASCADE, null=True, blank=True, related_name="grants"
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(user__isnull=False, group__isnull=True)
                    | models.Q(user__isnull=True, group__isnull=False)
                ),
                name="grant_has_exactly_one_principal",
            )
        ]

    def clean(self):
        required_scope_field = {
            self.SCOPE_STORAGE_NODE: "scope_storage_node",
            self.SCOPE_GROUP_STORAGE: "scope_group",
            self.SCOPE_ITEM_TYPE: "scope_item_type",
        }.get(self.scope_type)
        scope_fields = ["scope_storage_node", "scope_group", "scope_item_type"]
        for field_name in scope_fields:
            has_value = getattr(self, f"{field_name}_id") is not None
            if field_name == required_scope_field and not has_value:
                raise ValidationError({field_name: "Choose where this role applies."})
            if field_name != required_scope_field and has_value:
                raise ValidationError({field_name: "This doesn't match the chosen scope."})
