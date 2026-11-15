# Lab Buddy — Feature Plan

Lab Buddy is an open-source lab management app, built first for bio labs.
The goal is a small set of features that are solid and fast to use, not a long
list that nobody keeps up to date.

---

## Guiding principles

1. **People only enter what they would write on the tube.** If it isn't on
   the label or in their head at the bench, don't ask for it.
2. **One required field: the name.** Everything else is optional or has a default.
3. **Most data comes in bulk, not by hand:** paste from Excel, import a CSV,
   or fill a whole box at once.
4. **The app should do the bookkeeping.** Log who moved what, when it was
   created, and where it is, without asking.
5. **Every action takes 3 taps or fewer at the freezer**, on a phone with gloves on.
6. **No lock-in.** Everything can be exported to CSV at any time.
7. **If a feature needs constant upkeep to stay accurate, leave it out**
   (or make it a by-product of something people do anyway).

---

## What a user actually enters

| Field | Required? | How it gets filled |
| --- | --- | --- |
| Name / label text | Yes | Typed, pasted, or imported |
| Location (box + slot) | Yes, implied | Clicking a slot in the box view sets it |
| Type (plasmid, cell line, reagent…) | No | Defaults to the box's usual type |
| Owner | No | The logged-in user |
| Date | No | Today |
| Concentration / volume | No | Optional free text, e.g. "50 ng/µL" |
| Notes | No | Free text |
| Custom fields | No | Set per type by the lab admin, all optional |

Things like lot numbers, passage numbers, and expiry dates are optional
custom fields, not built-in requirements.

---

## On sample family trees

A full parent → child tree is hard to keep accurate, because nobody records
every derivation by hand. Instead:

- **Aliquot button:** "Split this into N tubes" creates the copies and links
  them to the original automatically. No extra typing.
- **Optional "made from" field:** a plain link to another sample. If people
  skip it, nothing breaks.
- **No tree diagram in v1.** Showing "made from" and "aliquots" on the sample
  page is enough.

---

## v1: core (must be solid)

### Storage
- Locations: Freezer/Fridge/Dewar/Shelf → (optional Rack) → Box → Slot.
  Racks are optional because many labs don't track them.
- **Box view:** grid of slots (9x9, 10x10, 8x12, custom). Click an empty slot
  to add, click a filled slot to view. Drag to move.
- **Fill a box fast:** paste a column from Excel and it fills slots in order.
- **Search:** one box that searches names, notes, and custom fields, and shows
  the freezer → box → slot path.
- **Move / take out / mark as used up**, with the history saved automatically.

### Inventory (reagents & consumables)
- Same item model as samples, with an optional quantity and a "low stock at" number.
- Low-stock list on the dashboard. (Expiry alerts only if the item has an expiry date.)
- "Used one" / "Used up" buttons. No forced stock counting.

### Labels
- 3–5 built-in templates for common cryo tube and box labels.
- Fields: name, date, owner, short ID, Data Matrix code.
- Sized for tiny tubes: the code is ≈4 mm, so it fits on cap-tops and 0.5 ml tubes.
- Print to **PDF** (works with any printer and label sheet, 300 dpi or better for tube labels).
- Print one label, a whole box, or a selection.

### Codes & scanning
- Every item, box and storage location gets a short ID (e.g. `7KX9-M2QH`) and a
  **Data Matrix** code automatically. The code holds only the ID, never a URL.
- Codes are always read by the **Lab Buddy scanner**: the in-app camera scanner
  (installable as a phone app) or any 2D USB/Bluetooth scanner. Never by the
  phone's own camera app. No scanner hardware needed.
- Pre-barcoded tubes and vendor barcodes are accepted too.
- Details: [SCANNING.md](SCANNING.md).

### Import / export
- CSV/Excel import with a column-matching step and a preview before saving.
- Export anything (a box, a freezer, search results, or everything) to CSV.
- Full backup and restore for admins.

### Users
- Groups and subgroups, built-in and custom roles, permissions per freezer/box/item type, private codes. See [PERMISSIONS.md](PERMISSIONS.md).
- Automatic history on every item: created, moved, edited, used up (who + when).

---

## v2: useful additions

- Direct printing to Zebra (ZPL) and Brady/DYMO label printers.
- Custom label template editor.
- Equipment booking calendar.
- Order requests (request → ordered → received).
- Simple "empty slots" finder across freezers.
- Handover: reassign all of a person's items when they leave.
- Freezer failure helper: list a freezer's contents and suggest free space elsewhere.
- Sequence file attachments (GenBank/FASTA) for plasmids and primers.
- SSO (Google, Microsoft, university login).

## Later / community-driven

- Temperature sensor integrations.
- Chemical hazard tags and SDS links.
- Offline mode.
- AI helpers (natural-language search, cleaning messy spreadsheets on import).
- Plugins for field-specific needs.

## Left out on purpose

- Full electronic lab notebook (other good open-source tools already exist).
- Forced freeze/thaw counting (nobody logs every thaw).
- Detailed lineage trees (see above).
- Budget and grant accounting.

---

## Who else can use it

The core is generic: **location → container → item with optional custom fields.**
That works for:

| Who | Main use |
| --- | --- |
| Chemistry labs | Chemical inventory on shelves and in cabinets |
| Clinical / biobanks | Sample locations and history |
| Teaching labs | Kit inventory and checkouts |
| Core facilities | Shared storage and, later, booking |
| Makerspaces / hardware labs | Parts bins and labels |
| Small stores / kitchens | Shelf maps, stock levels, labels |

---

## Open-source essentials

- **Easy to install:** one container and one data folder. One `docker run`
  command, or one-click deploy on Railway/Render/Fly.io (see [STACK.md](STACK.md)).
- **Setup in the browser:** first run asks for lab name and admin account, with no config files.
- **Safe upgrades:** database migrations tested on every release; a backup is
  made automatically before upgrading.
- **Backup button:** admins can download the whole lab's data as one file.
- **Stable data model:** few, well-chosen tables so contributors and other
  tools can rely on them.
- **REST API** with docs, so labs can script their own imports or integrations.
- **Tests** for the core flows (add, move, search, import, print) and CI on
  every pull request.
- **Demo data** loaded with one command, so people can try it in a minute.
- **Docs:** user guide with screenshots, admin/install guide, contributor guide.
- **Translations** ready from the start (Django and React both support this).
- **Accessible UI:** keyboard use, good contrast, large touch targets.
- **License:** AGPL-3.0 if you want hosted copies to stay open, or MIT/Apache-2.0
  if you want the widest use (including by companies).
