from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.accounts.models import User


class SignInSerializer(serializers.Serializer):
    # Usually an email address; a demo install's owner signs in as plain "admin".
    email = serializers.CharField(max_length=254)
    password = serializers.CharField(max_length=256, trim_whitespace=False)

    def validate_email(self, email):
        return email.strip().lower()


class CodeSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=32)


class NewPasswordSerializer(serializers.Serializer):
    password = serializers.CharField(max_length=256, trim_whitespace=False)

    def validate(self, submitted):
        validate_password(submitted["password"], user=self.context.get("user"))
        return submitted


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(max_length=256, trim_whitespace=False)
    new_password = serializers.CharField(max_length=256, trim_whitespace=False)

    def validate(self, submitted):
        user = self.context["user"]
        if not user.check_password(submitted["current_password"]):
            raise serializers.ValidationError({"current_password": "That password is not right."})
        validate_password(submitted["new_password"], user=user)
        return submitted


class ConfirmPasswordSerializer(serializers.Serializer):
    password = serializers.CharField(max_length=256, trim_whitespace=False)


class UserSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "display_name", "email"]


class CurrentUserSerializer(serializers.ModelSerializer):
    has_two_factor = serializers.BooleanField(read_only=True)
    lab_name = serializers.CharField(source="lab.name", read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "display_name", "has_two_factor", "lab_name"]
        read_only_fields = ["id", "email", "has_two_factor", "lab_name"]
