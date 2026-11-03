"""Visibility choices shared by storage locations and items."""

from django.db import models


class Visibility(models.TextChoices):
    ORGANIZATION = "organization", "Everyone in the lab"
    GROUPS = "groups", "Only chosen groups"
    PRIVATE = "private", "Only the owner"
