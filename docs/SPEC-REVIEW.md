# Review of the Design Blueprint and UX Spec

Reviewed against Lab Buddy's goals:
- data entry people will actually do
- a small core that is solid, not a long feature list
- open source, with one container and few moving parts

**Overall:** both documents are excellent and mostly agree with our plan. The
storage model, the "scan now, fill in later" queue, the aliquot flow, and the
regression list are the best ideas in them. The main risk is scope: as written,
v1 is roughly three products. The changes below keep the ideas and move the
timing.

---

## 1. Adopt as-is (these fit our plan exactly)

| Idea | Why it matters |
| --- | --- |
| **"Add in under 10 s, find faster than walking to the freezer"** | Our main design rule from now on |
| **Storage stored as a real tree** (`parent_id` + path), any depth | LN2 tanks and odd shelving just work; one UI component at every level |
| **Box vs. Pouch** | No fake slot numbers for a bag of swabs |
| **No fake precision** (no fill bar without a capacity, no temperature line without a sensor) | Builds trust |
| **Pending queue: scan now, fill in details later** | Directly solves "people won't type at the freezer" |
| **Save & next slot**, paste-a-column, bulk box creation, starter templates | Cuts entry time |
| **Aliquot dialog** (N tubes, slots and labels in one step) | Creates lineage as a by-product, with no manual family-tree entry |
| **Barcode is an attribute, not the identity**; accept pre-barcoded tubes | Needed for labs that buy pre-barcoded tubes |
| **Global scanner capture** (USB scanners anywhere in the app) | Cheap and makes scanning feel built in |
| **Undo + 30-day trash, no hard deletes** | Safety for a shared tool |
| **Import wizard** with preview and one-click undo | The adoption gate |
| **Printable box maps** | Labs will keep paper on the freezer anyway |
| **Server-side PDF labels** as the main print path | Matches our stack |
| **One item per slot**, with a rare "two tubes in one slot" flag | Simple and true to life |
| **Unique `(container, position)` + inline conflict messages** | Will happen in week one |
| **Regression register (§13)** | Keep as an engineering checklist / test cases |
| **Accessibility rules** (keyboard path for drawing, never colour alone) | Required for institutional use |
| **Dashed = draft, solid = saved** convention | Clear, consistent visual language |

## 2. Adopt, but simplify

| Idea | Simplification |
| --- | --- |
| **10 typed entity tables** (cell line, plasmid, antibody…) | v1: **one Item table** + **type presets** (plasmid, cell line, antibody, oligo, chemical, consumable, sample) that ship with suggested optional fields. Add the rich *field types* (quantity + unit, sequence, reference, date, lot) instead of separate tables. Promote a type to real columns only when it needs special behaviour. Much less code for contributors to learn. |
| **Lot as a first-class entity** | Keep, but invisible: typing a lot number autocompletes and creates the Lot record behind the scenes. Nobody fills in a lot form. |
| **Lineage tab** | Keep, but it's only filled by actions (aliquot, later recipes) plus an optional "made from" link. Hide the tab when there's nothing to show. |
| **Custody verbs (13 of them)** | v1: create, move, take (partial), used up, dispose, return, transfer owner. Lend / check-out / check-in later. |
| **Freeze–thaw counter** | Only counts when people actually use check-out; hidden otherwise (same "no fake precision" rule). |
| **Fuzzy search + synonyms** | v1: normalised matching (case, spaces, hyphens: "Tris-HCl" = "tris hcl") + per-item aliases + "did you mean" using a small Python library. Works on SQLite and Postgres with no search server. |
| **Roles: 7 roles + per-node permissions** | Adopted and extended: 8 built-in roles, custom roles, groups with subgroups, permissions per freezer/box/item type. See [PERMISSIONS.md](PERMISSIONS.md). |
| **Multi-lab, multi-department** | Free: one lab per install. Multi-lab and Institute → Department → Lab hierarchies are **premium**. `lab_id` on everything from day one. |
| **Audit log with DB role separation** | Not possible on SQLite. v1: append-only audit table enforced in app code + soft deletes + reason on edits. v2: hash chain + `verify` command (works on both databases). |
| **Magic-link login** | Needs an email server (an extra moving part). v1: password login; magic link turns on only if email settings are given. |
| **`docker compose up`** | Replace with our single container (`docker run`, SQLite in `/data`). Compose only for the optional Postgres/Caddy setups. |
| **Label designer** | Keep (the prototype has it), but v1 prints PDF only. ZPL/Brother/DYMO in v2. |
| **Command palette (⌘K)** | Cheap. Fine in v1 if it reuses the search API; otherwise v1.1. |

## 3. Move to later versions

| Idea | When | Why |
| --- | --- | --- |
| **Offline mode with sync** | v2 | Sync and conflict handling is a large, bug-prone area. v1 bench mode is online-only. v2 starts with an offline *scan queue* only (append-only, almost no conflicts). |
| Kiosk mode (badge/PIN) | v2 | Needs shared-device auth |
| Pull lists | v1.1 | Valuable, but builds on search + bench mode |
| Search "Map" view | v2 | Nice demo, not core |
| Time-out-of-freezer | v3 | Needs consistent scan-out/scan-in habits |
| Offboarding wizard, comments, dead-stock report | v1.1 | Cheap once custody events exist; high value. First thing after v1. |
| Recipes / runs | v2 | Big feature; start as "recipe + record a batch", inventory-moving after |
| Requests / approvals | v2 | Keep the "you already have this" check; it's the best part |
| Notifications with escalation, Slack bot | v2 | Needs background jobs; v1 = in-app alerts on the dashboard |
| Named importers (Quartzy, FreezerPro, Benchling…) | v2 | Good community contributions once the import framework exists. Rack-scanner CSV (Ziath/FluidX) is small, so v1.1. |
| Fill-rate forecasting, defrost mode, failure playbook | v2–v3 | |
| Temperature sensors | v3 | |
| Equipment, chemicals/EHS, biosafety modules | v3 | The blueprint itself says these aren't the wedge |
| Hash-chain anchoring, signatures, validation package (tiers v3–v5) | Later / commercial | Out of scope for the open-source core |
| Invoice/photo-to-item, publication linkage, shared validation library | Later | Good long-term bets |
| Plugin system | v2 | Design it after the core API settles; a stable REST API is enough first |

## 4. Watch-outs

- **Box-lid codes:** private by default (only people with access can open them).
  A login-free public link is opt-in per box, unguessable, and revocable. See [PERMISSIONS.md](PERMISSIONS.md).
  Codes are Data Matrix with a short ID, read only by the in-app scanner. See [SCANNING.md](SCANNING.md).
- **Sheet widget:** agree with "stop investing in it". Make scan flows and
  paste-a-column the main path.
- **Space Grotesk in dense grids:** test legibility at small sizes in the 9×9
  box view and on phones before committing.
- **Visual drag-to-draw builder:** it's the signature feature and worth keeping
  in v1, but ship **templates + form builder first** so people can start in
  under 5 minutes, then offer the visual builder for irregular freezers.
- **Two modes (desk/bench)** are right, but share the same API and components;
  bench mode is a set of routes, not a second app.

---

## 5. Answers to the blueprint's open decisions

1. **One item per slot or a stack?** One per slot, with a `co_located` flag.
2. **Typed entities vs. custom fields?** Hybrid, leaning generic: one Item table,
   type presets, rich field types. Typed columns only when behaviour demands it.
3. **How far do protocols go in v1?** Not in v1. v2 records batches; inventory-moving after that.
4. **Request auto-approve threshold?** Per-lab setting, off by default.
5. **Hosted version?** Marketplace hosting (Railway, PikaPods, Elestio) is the
   hosted version for now and pays a revenue share. Own hosting only if demand appears.
6. **Wedge?** Neither for v1. The wedge is **"the fastest freezer tool, with a
   real visual layout and scan-now-fill-later."** Add the human layer
   (offboarding, comments, dead stock) next because it's cheap once custody exists.
7. **GxP / Part 11?** Explicitly out of scope until there's demand. Keep the
   audit hygiene, which is cheap.

**License:** the blueprint recommends **AGPL-3.0**. That fits: marketplaces like
Railway and PikaPods host unmodified open-source apps, so AGPL doesn't block them.

---

## 6. Proposed v1 (merged)

1. **Storage:** tree of any depth; form builder + starter templates; visual
   drag-to-draw builder; boxes and pouches; bulk box creation; box grid with
   colour-by; drag to move; printable box maps.
2. **Items:** one Item model + type presets + rich field types; invisible lot records.
3. **Fast entry:** single check-in with *Save & next slot*; paste-a-column;
   batch sheet; aliquot dialog.
4. **Scanning:** Data Matrix + short IDs, global USB scanner capture, in-app
   camera scanner (never the phone's own camera app), external barcodes,
   pending queue. See [SCANNING.md](SCANNING.md).
5. **Custody:** create, move, take, used up, dispose, return, transfer owner.
   Undo + 30-day trash.
6. **Search:** normalised + aliases + "did you mean"; location shown in every result.
7. **Labels:** templates + designer, PDF output, sheet start-position picker.
8. **Import/export:** wizard with preview and undo; full CSV export; backup button.
9. **Bench mode:** scan, take, put, find (online).
10. **Admin:** groups + subgroups, built-in and custom roles, per-node permissions, private codes ([PERMISSIONS.md](PERMISSIONS.md)), audit log, dashboard (expiring, low stock, pending scans, nearly-full units).
11. **Ops:** single container, SQLite/Postgres, migrations with auto-backup, `/health`.

**v1.1:** offboarding, comments, dead-stock report, pull lists, rack-scanner CSV, ⌘K.
