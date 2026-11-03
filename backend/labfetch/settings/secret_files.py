"""Secrets that are created automatically on first run.

A lab should not have to invent a secret key. If one isn't given through an
environment variable, a random one is created once and kept in the data
folder, readable only by the app's own user.
"""

import os
import secrets
from pathlib import Path


def read_or_create_secret(secret_directory: Path, file_name: str) -> str:
    secret_directory.mkdir(parents=True, exist_ok=True)
    os.chmod(secret_directory, 0o700)
    secret_path = secret_directory / file_name

    if secret_path.exists():
        return secret_path.read_text().strip()

    new_secret = secrets.token_urlsafe(64)
    # O_EXCL makes this safe if two workers start at the same moment.
    try:
        file_descriptor = os.open(secret_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        return secret_path.read_text().strip()
    with os.fdopen(file_descriptor, "w") as secret_file:
        secret_file.write(new_secret)
    return new_secret
