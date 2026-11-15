from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.core.models import Lab


class FirstRunSetupSerializer(serializers.Serializer):
    setup_token = serializers.CharField(
        max_length=200, required=False, allow_blank=True, trim_whitespace=True
    )
    lab_name = serializers.CharField(max_length=200)
    display_name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(max_length=256, trim_whitespace=False, write_only=True)

    def validate_email(self, email):
        return email.strip().lower()

    def validate(self, submitted):
        validate_password(submitted["password"])
        return submitted


class LabSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lab
        fields = ["id", "name", "require_two_factor", "expiry_warning_days", "created_at"]
        read_only_fields = ["id", "created_at"]
