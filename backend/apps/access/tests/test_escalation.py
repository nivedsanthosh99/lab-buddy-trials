"""Nobody can hand out more power than they have."""

from apps.access.models import Grant, Role, RolePermission
from conftest import give_role


def make_role_manager(lab, make_person):
    """Someone who may assign roles and manage roles, but isn't an Owner or Admin."""
    role = Role.objects.create(lab=lab, name="Role manager")
    for code in ["people.assign_roles", "admin.manage_roles", "items.view", "storage.view"]:
        RolePermission.objects.create(role=role, code=code)
    person = make_person("Rory Roles")
    Grant.objects.create(lab=lab, user=person, role=role, scope_type="lab")
    return person


def test_cannot_give_a_role_with_permissions_you_lack(lab, make_person, client_for):
    manager = make_role_manager(lab, make_person)
    researcher_role = Role.objects.get(lab=lab, built_in_key="researcher")
    response = client_for(manager).post(
        "/api/grants/", {"user": manager.pk, "role": researcher_role.pk, "scope_type": "lab"}, format="json"
    )
    assert response.status_code == 403


def test_cannot_build_a_role_more_powerful_than_yourself(lab, make_person, client_for):
    manager = make_role_manager(lab, make_person)
    response = client_for(manager).post(
        "/api/roles/", {"name": "Sneaky", "permissions": ["admin.backups"]}, format="json"
    )
    assert response.status_code == 403


def test_admin_cannot_make_an_owner(lab, owner, make_person, client_for):
    admin = make_person("Ada Admin", "admin")
    owner_role = Role.objects.get(lab=lab, built_in_key="owner")
    response = client_for(admin).post(
        "/api/grants/", {"user": admin.pk, "role": owner_role.pk, "scope_type": "lab"}, format="json"
    )
    assert response.status_code == 403


def test_last_owner_cannot_be_removed_or_deactivated(lab, owner, make_person, client_for):
    owner_grant = Grant.objects.get(user=owner, role__built_in_key="owner")
    client = client_for(owner)
    assert client.delete(f"/api/grants/{owner_grant.pk}/").status_code == 403
    second_owner = make_person("Second Owner", "owner")
    assert client_for(second_owner).post(f"/api/people/{owner.pk}/deactivate/").status_code == 200


def test_admin_cannot_deactivate_an_owner(lab, owner, make_person, client_for):
    admin = make_person("Ada Admin", "admin")
    assert client_for(admin).post(f"/api/people/{owner.pk}/deactivate/").status_code == 403


def test_grant_scope_must_belong_to_this_lab(lab, owner, client_for):
    viewer_role = Role.objects.get(lab=lab, built_in_key="viewer")
    response = client_for(owner).post(
        "/api/grants/",
        {"user": owner.pk, "role": viewer_role.pk, "scope_type": "storage_node"},
        format="json",
    )
    assert response.status_code == 400


def test_groups_nest_at_most_two_levels(lab, owner, client_for):
    client = client_for(owner)
    top = client.post("/api/groups/", {"name": "Lab"}, format="json").json()
    middle = client.post("/api/groups/", {"name": "Project", "parent": top["id"]}, format="json").json()
    bottom = client.post("/api/groups/", {"name": "Team", "parent": middle["id"]}, format="json")
    assert bottom.status_code == 201
    too_deep = client.post("/api/groups/", {"name": "Too deep", "parent": bottom.json()["id"]}, format="json")
    assert too_deep.status_code == 400


def test_role_given_to_group_counts_for_escalation_when_adding_members(
    lab, make_group, make_person, client_for
):
    group_manager_role = Role.objects.create(lab=lab, name="Group manager")
    RolePermission.objects.create(role=group_manager_role, code="people.manage_groups")
    manager = make_person("Gus Groups")
    Grant.objects.create(lab=lab, user=manager, role=group_manager_role, scope_type="lab")
    admins = make_group("Admins")
    give_role(lab, admins, "admin", group=True)
    response = client_for(manager).post(
        f"/api/groups/{admins.pk}/members/", {"user": manager.pk}, format="json"
    )
    assert response.status_code == 403
