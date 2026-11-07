"""Every API address refuses visitors who aren't signed in.

Only the few public ones (sign-in, setup, session, invitations, public
links, health) answer, and they reveal nothing about the lab.
"""

import pytest
from django.urls import get_resolver
from rest_framework.test import APIClient

PUBLIC_ROUTE_NAMES = {
    "session",
    "sign-in",
    "sign-in-two-factor",
    "sign-in-recovery-code",
    "sign-out",
    "two-factor-enrollment",
    "invitation",
    "first-run-setup",
    "public-item",
}


def all_api_routes():
    api_resolver = next(pattern for pattern in get_resolver().url_patterns if str(pattern.pattern) == "api/")
    for included in api_resolver.url_patterns:
        prefix = str(included.pattern)
        for route in getattr(included, "url_patterns", [included]):
            yield route.name, "/api/" + prefix + str(route.pattern)


@pytest.mark.parametrize("route_name,route", list(all_api_routes()))
def test_route_needs_sign_in(route_name, route, lab, owner, freezer_with_box):
    if route_name in PUBLIC_ROUTE_NAMES:
        return
    path = route
    for placeholder in [
        "<int:item_id>",
        "<int:node_id>",
        "<int:person_id>",
        "<int:group_id>",
        "<int:role_id>",
        "<int:grant_id>",
        "<int:job_id>",
        "<int:scan_id>",
        "<int:list_id>",
        "<int:link_id>",
        "<int:template_id>",
        "<int:item_type_id>",
        "<int:field_id>",
        "<int:membership_id>",
    ]:
        path = path.replace(placeholder, "1")
    path = path.replace("<slug:action>", "take-out").replace("<str:step>", "preview")
    client = APIClient()
    for method in ["get", "post"]:
        response = getattr(client, method)(path)
        assert response.status_code in {401, 403, 405}, (
            f"{method.upper()} {path} answered {response.status_code}"
        )
