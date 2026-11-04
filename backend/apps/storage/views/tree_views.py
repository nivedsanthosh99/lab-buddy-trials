"""Reading storage: the whole tree, one location, and the contents of a box."""

from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import get_visible_storage_node, visible_items, visible_storage_nodes
from apps.items.models import Item
from apps.items.serializers import ItemListSerializer
from apps.items.services.placement import next_free_slot
from apps.items.views.references import ancestor_names_for
from apps.storage.fill_totals import fill_totals
from apps.storage.item_counts import count_items_in_storage
from apps.storage.layout import layout_for_lab
from apps.storage.models import StorageNode
from apps.storage.serializers import (
    ACCESS_NAVIGATION_ONLY,
    ACCESS_PRIVATE_PLACEHOLDER,
    StorageNodeSerializer,
    describe_hidden_node,
)


class StorageTreeView(APIView):
    """Every location the user can open, plus what they need to find their way to it."""

    def get(self, request):
        visible_nodes = list(visible_storage_nodes(request).prefetch_related("visible_groups"))
        visible_ids = {node.pk for node in visible_nodes}

        # Ancestors of reachable nodes, shown by name only, so a person with
        # access to one box can still click their way to it.
        ancestor_ids = {
            ancestor_id for node in visible_nodes for ancestor_id in node.ancestor_ids
        } - visible_ids
        navigation_nodes = StorageNode.objects.filter(lab=request.user.lab, pk__in=ancestor_ids)

        # Private children of visible nodes: shown as "Private box (3 items)".
        hidden_children = StorageNode.objects.filter(
            lab=request.user.lab, parent_id__in=visible_ids, archived_at__isnull=True
        ).exclude(pk__in=visible_ids)

        all_node_ids = visible_ids | ancestor_ids | {node.pk for node in hidden_children}
        item_counts = count_items_in_storage(all_node_ids)
        totals = fill_totals(request.user.lab)
        positions, directions = layout_for_lab(request.user.lab)
        context = {
            "item_counts": item_counts,
            "fill_totals": totals,
            "layout_positions": positions,
            "layout_directions": directions,
        }

        tree = StorageNodeSerializer(visible_nodes, many=True, context=context).data
        tree += [describe_hidden_node(node, ACCESS_NAVIGATION_ONLY, item_counts) for node in navigation_nodes]
        tree += [
            describe_hidden_node(node, ACCESS_PRIVATE_PLACEHOLDER, item_counts, totals, positions)
            for node in hidden_children
        ]
        return Response(sorted(tree, key=lambda node: (node["depth"], node["sort_order"], node["name"])))


class StorageNodeContentsView(APIView):
    """A location and what's in it. For boxes this fills the slot grid."""

    def get(self, request, node_id):
        node = get_visible_storage_node(request, node_id)
        items_here = Item.objects.filter(
            storage_node=node, deleted_at__isnull=True, status__in=Item.STATUSES_IN_STORAGE
        )
        items_user_can_see = (
            visible_items(request)
            .filter(storage_node=node, status__in=Item.STATUSES_IN_STORAGE)
            .select_related("item_type", "owner", "storage_node")
        )
        visible_item_ids = {item.pk for item in items_user_can_see}

        # Slots taken by items this person can't see are shown as "in use", nothing more.
        hidden_slots = [
            {"slot_row": row, "slot_column": column}
            for item_id, row, column in items_here.values_list("id", "slot_row", "slot_column")
            if item_id not in visible_item_ids and row is not None
        ]
        free_slot = next_free_slot(node) if node.has_slots else None
        breadcrumb_names = ancestor_names_for([node])

        return Response(
            {
                "node": StorageNodeSerializer(
                    node,
                    context={
                        "item_counts": count_items_in_storage([node.pk]),
                        "fill_totals": fill_totals(request.user.lab),
                    },
                ).data,
                "breadcrumb": [
                    {"id": ancestor_id, "name": breadcrumb_names.get(ancestor_id, "…")}
                    for ancestor_id in node.ancestor_ids
                ],
                "items": ItemListSerializer(
                    items_user_can_see, many=True, context={"ancestor_names": breadcrumb_names}
                ).data,
                "hidden_slots": hidden_slots,
                "next_free_slot": {"slot_row": free_slot[0], "slot_column": free_slot[1]}
                if free_slot
                else None,
            }
        )
