"""Checks custom field values against the item type's field definitions."""

import datetime
from decimal import Decimal, InvalidOperation
from urllib.parse import urlparse

from apps.core.errors import LabBuddyError
from apps.items.models import FieldKind

MAXIMUM_VALUE_LENGTH = 2000


def clean_field_values(item_type, submitted_values):
    """Returns only known fields, converted to safe types. Unknown keys are dropped."""
    if not submitted_values:
        return {}
    if not isinstance(submitted_values, dict):
        raise LabBuddyError("Custom fields must be a list of names and values.", code="invalid_fields")
    if item_type is None:
        return {}

    cleaned_values = {}
    for definition in item_type.field_definitions.all():
        raw_value = submitted_values.get(definition.key)
        if raw_value in (None, ""):
            continue
        cleaned_values[definition.key] = clean_one_value(definition, raw_value)
    return cleaned_values


def clean_one_value(definition, raw_value):
    text_value = str(raw_value).strip()[:MAXIMUM_VALUE_LENGTH]

    def invalid(message):
        return LabBuddyError(
            message, code="invalid_field", fields={f"field_values.{definition.key}": message}
        )

    if definition.kind == FieldKind.NUMBER:
        try:
            return str(Decimal(text_value.replace(",", ".")))
        except InvalidOperation as error:
            raise invalid(f"{definition.label} must be a number.") from error

    if definition.kind == FieldKind.DATE:
        try:
            return datetime.date.fromisoformat(text_value).isoformat()
        except ValueError as error:
            raise invalid(f"{definition.label} must be a date like 2026-03-31.") from error

    if definition.kind == FieldKind.CHOICE and definition.choices and text_value not in definition.choices:
        raise invalid(f"{definition.label} must be one of: {', '.join(definition.choices)}.")

    if definition.kind == FieldKind.LINK:
        # Only web links. "javascript:" links could run code when clicked.
        if urlparse(text_value).scheme not in {"http", "https"}:
            raise invalid(f"{definition.label} must start with https:// or http://.")

    return text_value
