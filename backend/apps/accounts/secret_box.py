"""Encrypts small secrets (authenticator-app keys) before they are stored."""

import base64
import hashlib

from cryptography.fernet import Fernet
from django.conf import settings


def _fernet():
    key_bytes = hashlib.sha256(settings.FIELD_ENCRYPTION_KEY.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key_bytes))


def encrypt_text(plain_text: str) -> str:
    return _fernet().encrypt(plain_text.encode()).decode()


def decrypt_text(encrypted_text: str) -> str:
    return _fernet().decrypt(encrypted_text.encode()).decode()
