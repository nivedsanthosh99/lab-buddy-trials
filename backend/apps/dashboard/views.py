"""The home page: what needs attention today.

Everything is worked out when the page loads, so no background jobs are needed.
"""

from datetime import timedelta

from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import visible_items, visible_storage_nodes
from apps.dashboard.summaries import boxes_with_fill, recent_activity, stat_cards, storage_units
from apps.items.models import Item
from apps.items.serializers import ItemListSerializer
from apps.items.views.references import ancestor_names_for
from apps.scanning.views import pending_scans_for
from apps.storage.models import StorageKind

LIST_LENGTH = 10
NEARLY_FULL_SHARE = 0.9


class DashboardView(APIView):
    def get(self, request):
        lab = request.user.lab
        items_in_storage = (
            visible_items(request)
            .filter(status__in=Item.STATUSES_IN_STORAGE)
            .select_related("storage_node", "item_type", "owner")
        )

        low_on_stock = items_in_storage.filter(
            quantity__isnull=False, low_stock_threshold__isnull=False, quantity__lte=F("low_stock_threshold")
        ).order_by("name")[:LIST_LENGTH]
        expiring_soon = items_in_storage.filter(
            expiry_date__isnull=False,
            expiry_date__lte=timezone.localdate() + timedelta(days=lab.expiry_warning_days),
        ).order_by("expiry_date")[:LIST_LENGTH]
        taken_out_by_me = items_in_storage.filter(
            status="taken_out", events__actor=request.user, events__kind="item.taken_out"
        ).distinct()[:LIST_LENGTH]

        shown_items = [*low_on_stock, *expiring_soon, *taken_out_by_me]
        context = {"ancestor_names": ancestor_names_for(shown_items)}

        visible_nodes = visible_storage_nodes(request)
        boxes = boxes_with_fill(visible_nodes)
        pending_scan_count = pending_scans_for(request).count()
        return Response(
            {
                "stats": stat_cards(items_in_storage, boxes, pending_scan_count, lab.expiry_warning_days),
                "storage_units": storage_units(visible_nodes, boxes),
                "recent_activity": recent_activity(request, visible_items(request).values("id")),
                "low_on_stock": ItemListSerializer(low_on_stock, many=True, context=context).data,
                "expiring_soon": ItemListSerializer(expiring_soon, many=True, context=context).data,
                "taken_out_by_me": ItemListSerializer(taken_out_by_me, many=True, context=context).data,
                "pending_scan_count": pending_scan_count,
                "nearly_full_boxes": self.nearly_full_boxes(request),
                "expiry_warning_days": lab.expiry_warning_days,
            }
        )

    def nearly_full_boxes(self, request):
        """Only boxes with a known size; a box without slots has no "full" (no fake precision)."""
        boxes = (
            visible_storage_nodes(request)
            .filter(kind=StorageKind.BOX, rows__isnull=False, columns__isnull=False)
            .annotate(
                filled=Count(
                    "items",
                    filter=Q(items__deleted_at__isnull=True, items__status__in=Item.STATUSES_IN_STORAGE),
                )
            )
        )
        nearly_full = [
            {"id": box.pk, "name": box.name, "filled": box.filled, "capacity": box.capacity}
            for box in boxes
            if box.capacity and box.filled / box.capacity >= NEARLY_FULL_SHARE
        ]
        return sorted(nearly_full, key=lambda box: box["filled"] / box["capacity"], reverse=True)[
            :LIST_LENGTH
        ]
