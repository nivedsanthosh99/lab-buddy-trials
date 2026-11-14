"""The layout builder: arranging what's inside a location, and adding copies beside it."""

from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import get_visible_storage_node, require_storage_permission, visible_storage_nodes
from apps.storage.copying import add_copy_beside, locations_inside
from apps.storage.layout import SIDES, arrange_in_a_line, move_to_cells, siblings_of
from apps.storage.models import ChildLayout
from apps.storage.serializers import StorageNodeSerializer
from apps.storage.views.change_views import (
    edit_permission_for_kind,
    read_form,
    require_permission_to_add_under,
)


class ArrangeSerializer(serializers.Serializer):
    direction = serializers.ChoiceField(choices=ChildLayout.choices)


class CellSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    row = serializers.IntegerField(min_value=1, max_value=30)
    column = serializers.IntegerField(min_value=1, max_value=30)


class RearrangeSerializer(serializers.Serializer):
    cells = serializers.ListField(child=CellSerializer(), min_length=1, max_length=500)


class CopyBesideSerializer(serializers.Serializer):
    side = serializers.ChoiceField(choices=SIDES)


def require_permission_to_arrange(request, parent):
    """Arranging needs the right to change each kind of location inside (boxes or units).

    An empty location has nothing inside to check, so then the right to change
    the location itself is needed.
    """
    kinds_inside = {child.kind for child in siblings_of(parent, parent.lab)}
    if not kinds_inside:
        require_storage_permission(request, edit_permission_for_kind(parent.kind), parent)
    for kind in kinds_inside:
        require_permission_to_add_under(request, parent, kind)


class ArrangeView(APIView):
    """POST {direction}: everything inside in one column (top to bottom) or one row (side by side)."""

    def post(self, request, node_id):
        parent = get_visible_storage_node(request, node_id)
        require_permission_to_arrange(request, parent)
        arrange_in_a_line(parent=parent, direction=read_form(ArrangeSerializer, request)["direction"], actor=request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class RearrangeView(APIView):
    """POST {cells: [{id, row, column}]}: new places for some of the locations inside."""

    def post(self, request, node_id):
        parent = get_visible_storage_node(request, node_id)
        require_permission_to_arrange(request, parent)
        cells = read_form(RearrangeSerializer, request)["cells"]
        move_to_cells(
            parent=parent,
            new_cells={cell["id"]: (cell["row"], cell["column"]) for cell in cells},
            actor=request.user,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class CopyBesideView(APIView):
    """POST {side}: an identical, empty copy of this location above, below, left or right of it."""

    def post(self, request, node_id):
        node = get_visible_storage_node(request, node_id)
        side = read_form(CopyBesideSerializer, request)["side"]
        for kind in set(locations_inside(node).values_list("kind", flat=True)):
            require_permission_to_add_under(request, node.parent, kind)

        copyable_ids = set(visible_storage_nodes(request).filter(path__startswith=node.path).values_list("pk", flat=True))
        copy = add_copy_beside(node=node, side=side, actor=request.user, copyable_ids=copyable_ids)
        return Response(StorageNodeSerializer(copy).data, status=status.HTTP_201_CREATED)
