from rest_framework import serializers

from apps.access.models import Grant, Group, Membership, Role
from apps.access.permission_catalog import ALL_PERMISSION_CODES
from apps.accounts.models import User


class GroupSerializer(serializers.ModelSerializer):
    member_count = serializers.IntegerField(source="memberships.count", read_only=True)

    class Meta:
        model = Group
        fields = ["id", "name", "description", "parent", "member_count"]

    def validate_parent(self, parent):
        if parent is not None and parent.lab_id != self.context["lab"].pk:
            raise serializers.ValidationError("Unknown group.")
        return parent


class MembershipSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.display_name", read_only=True)
    group_name = serializers.CharField(source="group.name", read_only=True)

    class Meta:
        model = Membership
        fields = ["id", "user", "user_name", "group", "group_name", "is_group_admin"]


class RoleSerializer(serializers.ModelSerializer):
    permissions = serializers.ListField(
        child=serializers.ChoiceField(choices=sorted(ALL_PERMISSION_CODES)), write_only=True, required=False
    )
    permission_codes = serializers.SerializerMethodField()

    class Meta:
        model = Role
        fields = ["id", "name", "description", "built_in_key", "permissions", "permission_codes"]
        read_only_fields = ["built_in_key"]

    def get_permission_codes(self, role):
        return sorted(role.permission_codes)


class GrantSerializer(serializers.ModelSerializer):
    role_name = serializers.CharField(source="role.name", read_only=True)
    principal_name = serializers.SerializerMethodField()
    scope_name = serializers.SerializerMethodField()

    class Meta:
        model = Grant
        fields = [
            "id",
            "user",
            "group",
            "principal_name",
            "role",
            "role_name",
            "scope_type",
            "scope_storage_node",
            "scope_group",
            "scope_item_type",
            "scope_name",
            "created_at",
        ]

    def get_principal_name(self, grant):
        return grant.user.display_name if grant.user_id else grant.group.name

    def get_scope_name(self, grant):
        scope_record = grant.scope_storage_node or grant.scope_group or grant.scope_item_type
        return str(scope_record) if scope_record else "Whole lab"

    def validate(self, submitted):
        lab = self.context["lab"]
        for field_name in ["user", "group", "role", "scope_storage_node", "scope_group", "scope_item_type"]:
            record = submitted.get(field_name)
            if record is not None and record.lab_id != lab.pk:
                raise serializers.ValidationError({field_name: "Unknown."})
        grant = Grant(lab=lab, **submitted)
        if bool(grant.user_id) == bool(grant.group_id):
            raise serializers.ValidationError("Give the role to either a person or a group.")
        grant.clean()
        return submitted


class PersonSerializer(serializers.ModelSerializer):
    has_two_factor = serializers.BooleanField(read_only=True)
    group_ids = serializers.SerializerMethodField()
    has_accepted_invitation = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "display_name",
            "is_active",
            "has_two_factor",
            "group_ids",
            "has_accepted_invitation",
            "last_login",
            "date_joined",
        ]
        read_only_fields = ["email", "is_active", "last_login", "date_joined"]

    def get_group_ids(self, user):
        return [membership.group_id for membership in user.memberships.all()]

    def get_has_accepted_invitation(self, user):
        return user.has_usable_password()


class InvitePersonSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    display_name = serializers.CharField(max_length=150)
    role = serializers.IntegerField(
        required=False, allow_null=True, help_text="Give this role for the whole lab."
    )
    group_ids = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=50)

    def validate_email(self, email):
        email = email.strip().lower()
        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError("Someone with this email already has an account.")
        return email
