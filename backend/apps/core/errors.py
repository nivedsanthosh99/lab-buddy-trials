"""One shape for every API error, so the React app can show them simply.

    {"error": {"code": "slot_taken", "message": "Slot A1 is already used.", "fields": {...}}}

Unexpected errors never reveal internal details to the browser.
"""

import logging

from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import Http404
from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


class LabFetchError(exceptions.APIException):
    """A problem the user can fix, with a stable code for the front end."""

    status_code = status.HTTP_400_BAD_REQUEST

    def __init__(self, message, code="invalid_request", status_code=None, fields=None):
        super().__init__(detail=message, code=code)
        self.error_code = code
        self.fields = fields or {}
        if status_code:
            self.status_code = status_code


def api_exception_handler(exception, context):
    if isinstance(exception, DjangoValidationError):
        if hasattr(exception, "error_dict"):
            exception = exceptions.ValidationError(detail=exception.message_dict)
        else:
            exception = exceptions.ValidationError(detail=exception.messages)
    elif isinstance(exception, DjangoPermissionDenied):
        exception = exceptions.PermissionDenied()
    elif isinstance(exception, Http404):
        exception = exceptions.NotFound()

    response = exception_handler(exception, context)
    if response is None:
        logger.exception("Unexpected error in the API", exc_info=exception)
        return Response(
            {"error": {"code": "server_error", "message": "Something went wrong on the server."}},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    response.data = {"error": describe_error(exception)}
    return response


def describe_error(exception):
    if isinstance(exception, LabFetchError):
        return {
            "code": exception.error_code,
            "message": str(exception.detail),
            "fields": exception.fields,
        }

    if isinstance(exception, exceptions.ValidationError):
        field_errors = exception.detail if isinstance(exception.detail, dict) else {}
        if isinstance(exception.detail, list):
            general_errors = exception.detail
        else:
            general_errors = field_errors.get("non_field_errors", [])
        first_message = general_errors[0] if general_errors else "Please check the highlighted fields."
        return {
            "code": "invalid",
            "message": str(first_message),
            "fields": flatten_field_errors(field_errors),
        }

    detail = getattr(exception, "detail", exception)
    error_code = getattr(detail, "code", None) or getattr(exception, "default_code", "error")
    return {"code": error_code, "message": str(detail)}


def flatten_field_errors(field_errors):
    flattened = {}
    for field_name, messages in field_errors.items():
        if isinstance(messages, list) and messages:
            flattened[field_name] = str(messages[0])
        else:
            flattened[field_name] = str(messages)
    return flattened
