from django.urls import path

from apps.access.views import grant_views, group_views, people_views, role_views

urlpatterns = [
    path("people/", people_views.PeopleListView.as_view(), name="people-list"),
    path(
        "people/<int:person_id>/<slug:action>/", people_views.PersonActionView.as_view(), name="person-action"
    ),
    path("groups/", group_views.GroupListView.as_view(), name="group-list"),
    path("groups/<int:group_id>/", group_views.GroupDetailView.as_view(), name="group-detail"),
    path("groups/<int:group_id>/members/", group_views.MembershipListView.as_view(), name="membership-list"),
    path(
        "groups/<int:group_id>/members/<int:membership_id>/",
        group_views.MembershipDetailView.as_view(),
        name="membership-detail",
    ),
    path("roles/", role_views.RoleListView.as_view(), name="role-list"),
    path("roles/<int:role_id>/", role_views.RoleDetailView.as_view(), name="role-detail"),
    path("permissions/", role_views.PermissionCatalogView.as_view(), name="permission-catalog"),
    path("grants/", grant_views.GrantListView.as_view(), name="grant-list"),
    path("grants/<int:grant_id>/", grant_views.GrantDetailView.as_view(), name="grant-detail"),
]
