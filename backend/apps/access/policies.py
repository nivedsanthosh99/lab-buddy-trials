"""The one place that answers "may this person do this?".

Views call these helpers instead of checking permissions themselves, so a
mistake can only live in one place, and it is tested heavily.
"""

from rest_framework.exceptions import NotFound, PermissionDenied

from apps.access.access_profile import AccessProfile, build_access_profile

PROFILE_ATTRIBUTE = "_lab_buddy_access_profile"


def get_access_profile(request) -> AccessProfile:
    """Built once per request and reused."""
    profile = getattr(request, PROFILE_ATTRIBUTE, None)
    if profile is None:
        profile = build_access_profile(request.user)
        setattr(request, PROFILE_ATTRIBUTE, profile)
    return profile


def require_lab_permission(request, code):
    if not get_access_profile(request).has_lab_permission(code):
        raise PermissionDenied("You don't have permission to do that.")


def require_permission_anywhere(request, code):
    if code not in get_access_profile(request).permissions_anywhere:
        raise PermissionDenied("You don't have permission to do that.")


# --- Items -------------------------------------------------------------------


def visible_items(request, code="items.view"):
    from apps.items.models import Item

    profile = get_access_profile(request)
    return (
        Item.objects.filter(lab=request.user.lab, deleted_at__isnull=True)
        .filter(profile.item_scope_filter(code))
        .filter(profile.visibility_filter())
        .distinct()
    )


def get_visible_item(request, item_id, include_trashed=False):
    """The item, if the user may see it. Otherwise 404, so IDs can't be probed."""
    from apps.items.models import Item

    profile = get_access_profile(request)
    item = (
        Item.objects.filter(lab=request.user.lab, pk=item_id)
        .select_related("storage_node", "item_type", "owner", "lot")
        .prefetch_related("visible_groups")
        .first()
    )
    if item is None or (item.deleted_at and not include_trashed):
        raise NotFound()
    if not (profile.can_on_item("items.view", item) or item.owner_id == request.user.pk):
        raise NotFound()
    if not profile.visibility_allows(item):
        raise NotFound()
    return item


def require_item_permission(request, code, item):
    if not get_access_profile(request).can_on_item(code, item):
        raise PermissionDenied("You don't have permission to do that to this item.")


def require_edit_permission(request, item):
    profile = get_access_profile(request)
    owns_item = item.owner_id == request.user.pk
    if profile.can_on_item("items.edit_any", item):
        return
    if owns_item and profile.can_on_item("items.edit_own", item):
        return
    raise PermissionDenied("You can only edit items you own.")


# --- Storage -----------------------------------------------------------------


def visible_storage_nodes(request, code="storage.view"):
    from apps.storage.models import StorageNode

    profile = get_access_profile(request)
    return (
        StorageNode.objects.filter(lab=request.user.lab, archived_at__isnull=True)
        .filter(profile.storage_scope_filter(code))
        .filter(profile.visibility_filter())
        .distinct()
    )


def can_open_storage_node(request, node):
    profile = get_access_profile(request)
    return profile.can_on_storage_path("storage.view", node.path) and profile.visibility_allows(node)


def get_visible_storage_node(request, node_id):
    from apps.storage.models import StorageNode

    node = (
        StorageNode.objects.filter(lab=request.user.lab, pk=node_id, archived_at__isnull=True)
        .prefetch_related("visible_groups")
        .first()
    )
    if node is None or not can_open_storage_node(request, node):
        raise NotFound()
    return node


def require_storage_permission(request, code, node):
    if not get_access_profile(request).can_on_storage_path(code, node.path):
        raise PermissionDenied("You don't have permission to do that here.")
