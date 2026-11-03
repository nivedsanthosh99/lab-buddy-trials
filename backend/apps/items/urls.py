from django.urls import path

from apps.items.views import (
    action_views,
    box_fill_views,
    item_type_views,
    item_views,
    trash_and_lot_views,
)

urlpatterns = [
    path("items/", item_views.ItemListView.as_view(), name="item-list"),
    path("items/new/", item_views.ItemCreateView.as_view(), name="item-create"),
    path("items/fill-box/", box_fill_views.FillBoxView.as_view(), name="item-fill-box"),
    path("items/trash/", trash_and_lot_views.TrashListView.as_view(), name="item-trash"),
    path("items/<int:item_id>/", item_views.ItemDetailView.as_view(), name="item-detail"),
    path("items/<int:item_id>/history/", item_views.ItemHistoryView.as_view(), name="item-history"),
    path("items/<int:item_id>/relatives/", item_views.ItemRelativesView.as_view(), name="item-relatives"),
    path("items/<int:item_id>/aliquot/", action_views.AliquotView.as_view(), name="item-aliquot"),
    path("items/<int:item_id>/<slug:action>/", action_views.ItemActionView.as_view(), name="item-action"),
    path("item-types/", item_type_views.ItemTypeListView.as_view(), name="item-type-list"),
    path(
        "item-types/<int:item_type_id>/",
        item_type_views.ItemTypeDetailView.as_view(),
        name="item-type-detail",
    ),
    path(
        "item-types/<int:item_type_id>/fields/",
        item_type_views.FieldDefinitionListView.as_view(),
        name="field-list",
    ),
    path(
        "item-types/<int:item_type_id>/fields/<int:field_id>/",
        item_type_views.FieldDefinitionDetailView.as_view(),
        name="field-detail",
    ),
    path("lots/", trash_and_lot_views.LotSearchView.as_view(), name="lot-search"),
]
