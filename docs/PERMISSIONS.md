# Lab Buddy — Users, Groups, Roles & Permissions

Goal: permissions flexible enough for real labs (shared freezers, private
project boxes, students, collaborators), but still simple to understand.

**The whole model in one sentence:**
> A **role** (a set of permissions) is given to a **user or group**, on a
> **scope** (the whole lab, a freezer/rack/box, or a type of item).

---

## 1. Building blocks

### Organization
The top level of one install (e.g. "Sharma Lab" or "Dept. of Biochemistry").

### Groups and subgroups
- Groups can contain subgroups (e.g. `Lab → Cancer project → Organoid team`).
- A user can be in many groups.
- **A permission given to a group also applies to everyone in its subgroups.**
  (Give "Cancer project" access to Freezer 2 → the organoid team gets it too.)
- Groups have their own admins, so a PI or team lead can manage their own
  members without being a full admin.

### Permissions (the small, fixed list)

| Area | Permissions |
| --- | --- |
| Items | view · add · edit own · edit any · take/use · move · dispose · restore from trash |
| Storage | view · add/edit containers (boxes, pouches) · add/edit units and sections (freezers, racks) |
| Labels | print · create/edit templates |
| Data | import · export · bulk edit |
| People | invite users · manage groups · assign roles |
| Admin | manage roles · lab settings · view audit log · backups |
| Later (v2) | approve requests · approve disposal · manage recipes · book equipment |

### Roles = named sets of permissions

Built-in roles (editable copies can be made from any of them):

| Role | Typical person | Summary |
| --- | --- | --- |
| **Owner** | Whoever installed it / PI | Everything, can't be locked out |
| **Admin** | Lab manager | Everything except deleting the organization |
| **Group lead** | PI, project lead | Manages their own groups and storage under them |
| **Researcher** | Postdoc, PhD student | Add, use, move, edit own items, print, import |
| **Trainee** | Rotation student, intern | Add and use; edit own; cannot dispose or edit others' items |
| **Technician** | Core facility staff | Manage storage and labels; edit any item; no people management |
| **Viewer** | Collaborator, auditor | Read-only |
| **Scanner / kiosk** | Shared tablet by the freezer | Scan, take, put; nothing else |

**Custom roles:** admins can create their own (e.g. "Can dispose but not import").
Custom roles are free.

### Scopes (where a role applies)

| Scope | Example |
| --- | --- |
| Whole organization/lab | "Researcher everywhere" |
| A storage node (applies to everything inside it) | "Viewer on Freezer 3", "Researcher on Rack B" |
| A group's storage | "Group lead on everything owned by Cancer project" |
| An item type | "Technician for Chemicals only" |

**Effective permissions = the combination of everything a user has been given**
(directly or through their groups). There are no "deny" rules in v1, because
they make permissions hard to reason about. To keep something private, use
visibility (below).

---

## 2. Visibility and privacy

Every storage node and item has a **visibility**. Children inherit it unless
changed.

| Visibility | Who can see it |
| --- | --- |
| **Organization** (default) | Any signed-in user in this install |
| **Lab** | Members of the lab |
| **Groups** | Only the chosen group(s) and their subgroups |
| **Private** | Only the owner (and admins) |
| **Public link** (opt-in, read-only) | Anyone with the link; only chosen fields shown |

- A private box inside a shared freezer shows as **"Private box (3 items)"**
  to others. They know the space is used, but not what's in it.
- Admins can see everything for emergencies (e.g. freezer failure), and every
  such access is written to the audit log.

### Codes (Data Matrix)
- A code holds **only a random short ID** (e.g. `7KX9M2QH`), never a URL,
  name, owner, or other data. Codes are read only by the Lab Buddy scanner
  (in-app camera or USB scanner). See [SCANNING.md](SCANNING.md).
- When scanned, the app checks the signed-in user's access:
  - Signed in with access → opens the item/box.
  - Signed in without access → "You don't have access to this box. Ask
    *Organoid team* for access." (No contents are shown.)
  - Not signed in → login page, unless the item has a **public link**.
- Public links are off by default, can be limited to chosen fields, can
  expire, and can be revoked. They are separate URLs the owner shares; they
  are never printed in a code. Labels never need reprinting when access changes.

---

## 3. How it's built (stays simple and fast)

- Tables: `Group` (with `parent_id`), `Membership`, `Role`, `RolePermission`,
  `Grant` (principal = user or group, role, scope type + scope id).
- Storage already uses a **materialized path** (`freezer3/rackB/box7`). A
  grant on a node becomes a path prefix, so checking access to anything
  inside it is one prefix match. This works on SQLite and Postgres and keeps
  search fast.
- Each user's effective permissions are computed once per request (and cached).
- Every permission change is written to the audit log.
- Permission checks live in one module with thorough tests. Because a bug
  here leaks data, this is the most heavily tested part of the app.

---

## 4. Free vs. Premium

Rule of thumb: **what a single lab needs is free; what an institution needs is
premium.** Institutions have budgets; single labs often don't.

| Feature | Community (free, open source) | Premium |
| --- | --- | --- |
| Users | Unlimited | Unlimited |
| Built-in + custom roles | ✅ | ✅ |
| Grants on storage nodes and item types | ✅ | ✅ |
| Visibility: org / lab / group / private / public link | ✅ | ✅ |
| Private codes (ID only, access checked on scan) | ✅ | ✅ |
| Groups | ✅ up to **2 levels** of subgroups (e.g. Lab → Project → Team) | **Unlimited depth** |
| Labs per install | **1** | **Many** |
| Org hierarchy (Institute → Department → Lab) | — | ✅ |
| Delegated admins per department | — | ✅ |
| Cross-lab sharing & "who has this?" search | — | ✅ |
| Login | Email + password, Google/Microsoft (OIDC) | + SAML SSO, SCIM user sync from university directory |
| Audit | Audit log + CSV export | + tamper-evident hash chain, compliance reports |
| Approval rules (e.g. trainee disposal needs approval) | Basic | Multi-step, per department |
| Support | Community | Email support, setup help |

### How premium is packaged (open core)
- Core app: **AGPL-3.0**, in the main repo.
- Premium features: an `ee/` folder under a commercial license (the model used
  by GitLab, Cal.com, and others), turned on with a license key. The free
  version must work fully without it.
- Contributors sign a simple **CLA** so the project can offer both licenses.
- Check each marketplace's rules on open-core apps before listing (PikaPods
  and Elestio focus on open-source apps; the free edition is what gets listed).

---

## 5. v1 vs. later

- **v1:** groups with subgroups (2 levels), the 8 built-in roles, custom roles,
  grants on lab/node/item type, all visibility levels, private codes,
  audit of permission changes.
- **v1.1:** group admins, "request access" button on the access-denied screen.
- **Premium track:** multi-lab, unlimited depth, institute hierarchy, SAML/SCIM,
  cross-lab sharing, advanced approvals.
