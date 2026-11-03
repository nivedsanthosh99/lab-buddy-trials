import { api } from "./http";
import type { Grant, Group, HistoryEvent, LabSettings, Membership, Page, Permission, Person, Role } from "./types";

export const adminApi = {
  people: () => api.get<Person[]>("people/"),
  invite: (invitation: { email: string; display_name: string; role?: number | null; group_ids?: number[] }) =>
    api.post<{ person: Person; invitation_path: string }>("people/", invitation),
  personAction: (personId: number, action: "deactivate" | "reactivate" | "reset-two-factor" | "new-invitation-link") =>
    api.post<Person & { invitation_path?: string }>(`people/${personId}/${action}/`),
  groups: () => api.get<Group[]>("groups/"),
  createGroup: (group: { name: string; parent: number | null; description?: string }) => api.post<Group>("groups/", group),
  deleteGroup: (groupId: number) => api.delete(`groups/${groupId}/`),
  members: (groupId: number) => api.get<Membership[]>(`groups/${groupId}/members/`),
  addMember: (groupId: number, userId: number) => api.post<Membership>(`groups/${groupId}/members/`, { user: userId }),
  removeMember: (groupId: number, membershipId: number) => api.delete(`groups/${groupId}/members/${membershipId}/`),
  roles: () => api.get<Role[]>("roles/"),
  permissions: () => api.get<Permission[]>("permissions/"),
  createRole: (role: { name: string; description: string; permissions: string[] }) => api.post<Role>("roles/", role),
  updateRole: (roleId: number, changes: { name?: string; description?: string; permissions?: string[] }) => api.patch<Role>(`roles/${roleId}/`, changes),
  deleteRole: (roleId: number) => api.delete(`roles/${roleId}/`),
  grants: (filter: { user?: number; group?: number }) => api.get<Grant[]>("grants/", filter),
  createGrant: (grant: { user?: number | null; group?: number | null; role: number; scope_type: string; scope_storage_node?: number | null; scope_group?: number | null; scope_item_type?: number | null }) =>
    api.post<Grant>("grants/", grant),
  deleteGrant: (grantId: number) => api.delete(`grants/${grantId}/`),
  labSettings: () => api.get<LabSettings>("lab/"),
  updateLabSettings: (changes: Partial<LabSettings>) => api.patch<LabSettings>("lab/", changes),
  auditLog: (page: number, kind?: string) => api.get<Page<HistoryEvent>>("audit-log/", { page, kind }),
};
