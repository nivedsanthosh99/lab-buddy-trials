"""Changing storage: add, edit, move, archive, privacy, templates, bulk boxes."""

from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.models import Group
from apps.access.policies import (
    get_access_profile,
    get_visible_storage_node,
    require_storage_permission,
)
from apps.core.errors import LabFetchError
from apps.history.recording import record_event
from apps.items.models import Item
from apps.items.views.references import find_groups, find_item_type
from apps.storage import starter_templates
from apps.storage.models import CONTAINER_KINDS
from apps.storage.serializers import (
    AddBoxesSerializer,
    MoveNodeSerializer,
    StarterTemplateSerializer,
    StorageNodeCreateSerializer,
    StorageNodeSerializer,
    StorageNodeUpdateSerializer,
    VisibilitySerializer,
)
from apps.storage.tree_changes import (
    archive_storage_node,
    change_visibility,
    check_grid_size,
    create_storage_node,
    move_storage_node,
)


def edit_permission_for_kind(kind):
    return "storage.edit_containers" if kind in CONTAINER_KINDS else "storage.edit_units"


def require_permission_to_add_under(request, parent, kind):
    code = edit_permission_for_kind(kind)
    profile = get_access_profile(request)
    allowed = profile.can_on_storage_path(code, parent.path) if parent else profile.has_lab_permission(code)
    if not allowed:
        raise PermissionDenied("You can't add storage here.")


def find_parent(request, parent_id):
    return get_visible_storage_node(request, parent_id) if parent_id else None


def read_form(serializer_class, request):
    form = serializer_class(data=request.data)
    form.is_valid(raise_exception=True)
    return form.validated_data


def node_response(node, status_code=status.HTTP_200_OK):
    return Response(StorageNodeSerializer(node).data, status=status_code)


class StorageNodeCreateView(APIView):
    def post(self, request):
        submitted = read_form(StorageNodeCreateSerializer, request)
        parent = find_parent(request, submitted.pop("parent", None))
        require_permission_to_add_under(request, parent, submitted["kind"])
        submitted["usual_item_type"] = find_item_type(request, submitted.pop("usual_item_type", None))
        node = create_storage_node(lab=request.user.lab, actor=request.user, parent=parent, **submitted)
        return node_response(node, status.HTTP_201_CREATED)


class StorageNodeDetailView(APIView):
    def patch(self, request, node_id):
        node = get_visible_storage_node(request, node_id)
        require_storage_permission(request, edit_permission_for_kind(node.kind), node)
        submitted = read_form(StorageNodeUpdateSerializer, request)

        if "usual_item_type" in submitted:
            submitted["usual_item_type"] = find_item_type(request, submitted["usual_item_type"])
        if "owner_group" in submitted:
            submitted["owner_group"] = Group.objects.filter(
                lab=request.user.lab, pk=submitted["owner_group"]
            ).first()
        if "rows" in submitted or "columns" in submitted:
            self.check_new_grid_fits_items(
                node, submitted.get("rows", node.rows), submitted.get("columns", node.columns)
            )

        for field_name, value in submitted.items():
            setattr(node, field_name, value)
        node.save()
        record_event(
            lab=node.lab,
            actor=request.user,
            kind="storage.edited",
            storage_node=node,
            summary=f"Edited “{node.name}”",
            details={"changed_fields": sorted(submitted)},
        )
        return node_response(node)

    def check_new_grid_fits_items(self, node, rows, columns):
        check_grid_size(node.kind, rows, columns)
        items_outside_new_grid = Item.objects.filter(
            storage_node=node, deleted_at__isnull=True, status__in=Item.STATUSES_IN_STORAGE
        ).exclude(slot_row__lte=rows, slot_column__lte=columns)
        if items_outside_new_grid.filter(slot_row__isnull=False).exists():
            raise LabFetchError(
                "Some items sit in slots outside the new size. Move them first.", code="grid_too_small"
            )


class StorageNodeActionView(APIView):
    def post(self, request, node_id, action):
        node = get_visible_storage_node(request, node_id)
        handler = getattr(self, f"do_{action.replace('-', '_')}", None)
        if handler is None:
            raise LabFetchError("Unknown action.", code="unknown_action", status_code=404)
        return handler(request, node)

    def do_move(self, request, node):
        require_storage_permission(request, edit_permission_for_kind(node.kind), node)
        new_parent = find_parent(request, read_form(MoveNodeSerializer, request)["parent"])
        require_permission_to_add_under(request, new_parent, node.kind)
        return node_response(move_storage_node(node=node, new_parent=new_parent, actor=request.user))

    def do_archive(self, request, node):
        require_storage_permission(request, edit_permission_for_kind(node.kind), node)
        archive_storage_node(node=node, actor=request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def do_visibility(self, request, node):
        require_storage_permission(request, edit_permission_for_kind(node.kind), node)
        submitted = read_form(VisibilitySerializer, request)
        change_visibility(
            node=node,
            visibility=submitted["visibility"],
            visible_groups=find_groups(request, submitted.get("visible_group_ids", [])),
            actor=request.user,
            include_contents=submitted["include_contents"],
        )
        node.refresh_from_db()
        return node_response(node)

    def do_add_boxes(self, request, node):
        require_storage_permission(request, "storage.edit_containers", node)
        submitted = read_form(AddBoxesSerializer, request)
        if submitted["box_size"] == "custom":
            rows, columns = submitted.get("rows"), submitted.get("columns")
        else:
            rows, columns = starter_templates.BOX_SIZES[submitted["box_size"]]
        boxes = starter_templates.create_boxes(
            lab=request.user.lab,
            actor=request.user,
            parent=node,
            count=submitted["count"],
            name_pattern=submitted["name_pattern"],
            rows=rows,
            columns=columns,
            first_number=submitted["first_number"],
            usual_item_type=find_item_type(request, submitted.get("usual_item_type")),
        )
        return Response(StorageNodeSerializer(boxes, many=True).data, status=status.HTTP_201_CREATED)


class StarterTemplateView(APIView):
    def get(self, request):
        return Response(
            {
                "templates": [
                    {"key": key, "title": template["title"]}
                    for key, template in starter_templates.STARTER_TEMPLATES.items()
                ],
                "box_sizes": list(starter_templates.BOX_SIZES),
            }
        )

    def post(self, request):
        submitted = read_form(StarterTemplateSerializer, request)
        parent = find_parent(request, submitted.get("parent"))
        require_permission_to_add_under(request, parent, "freezer")
        unit = starter_templates.create_from_starter_template(
            lab=request.user.lab,
            actor=request.user,
            template_key=submitted["template_key"],
            unit_name=submitted["name"],
            parent=parent,
        )
        return node_response(unit, status.HTTP_201_CREATED)
