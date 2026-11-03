from datetime import timedelta

from django.utils import timezone
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import get_access_profile, require_permission_anywhere
from apps.items.models import Item, Lot
from apps.items.serializers import ItemListSerializer, LotSerializer
from apps.items.views.references import ancestor_names_for

TRASH_KEEPS_ITEMS_FOR = timedelta(days=30)


class TrashListView(ListAPIView):
    """Items moved to the trash in the last 30 days that the user may restore."""

    serializer_class = ItemListSerializer

    def get_queryset(self):
        require_permission_anywhere(self.request, "items.restore")
        profile = get_access_profile(self.request)
        return (
            Item.objects.filter(
                lab=self.request.user.lab, deleted_at__gte=timezone.now() - TRASH_KEEPS_ITEMS_FOR
            )
            .filter(profile.item_scope_filter("items.restore"))
            .filter(profile.visibility_filter())
            .select_related("storage_node", "item_type", "owner")
            .distinct()
            .order_by("-deleted_at")
        )

    def list(self, request, *args, **kwargs):
        page = self.paginate_queryset(self.get_queryset())
        context = {"ancestor_names": ancestor_names_for(page)}
        return self.get_paginated_response(ItemListSerializer(page, many=True, context=context).data)


class LotSearchView(APIView):
    """Autocomplete for the lot number field."""

    def get(self, request):
        typed_text = (request.query_params.get("q") or "").strip()
        lots = Lot.objects.filter(lab=request.user.lab)
        if typed_text:
            lots = lots.filter(lot_number__istartswith=typed_text)
        return Response(LotSerializer(lots.order_by("-created_at")[:10], many=True).data)
