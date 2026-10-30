# Lab Buddy — Feature Plan

Lab Buddy is a lab management app, built first for bio labs, but designed so
chemistry, materials, clinical, and teaching labs can use it too.

Priority key: **P0** = MVP, **P1** = next, **P2** = later.

---

## 1. Storage & freezer management (core)

- **P0** Storage hierarchy: Building → Room → Freezer/Fridge/LN2 dewar/Shelf → Rack → Box → Position.
- **P0** Visual box editor: grid view (9x9, 10x10, 8x12 plates, custom sizes), color by sample type or owner, drag-and-drop to move samples.
- **P0** Visual freezer editor: draw shelves and racks so the screen matches the real freezer.
- **P0** Search "where is it?" by name, ID, owner, tag, or barcode, with a highlighted path to the slot.
- **P1** Bulk actions: move a whole box, add a 96-well plate from CSV, aliquot one sample into N tubes.
- **P1** Freeze/thaw counter per sample, with warnings past a limit.
- **P1** Lineage: parent → aliquot → derived sample (e.g. tissue → RNA → cDNA).
- **P1** Empty-slot finder: "find me 20 free spots in a -80".
- **P2** Freezer failure plan: one click to list everything in a freezer and suggest where to move it.
- **P2** Temperature monitoring: connect to sensors (or manual logs), alerts by email/Slack/SMS.

## 2. Inventory (reagents, consumables, equipment parts)

- **P0** Item catalog: name, vendor, catalog #, lot #, CAS #, location, quantity, unit, expiry.
- **P0** Low-stock and expiry alerts.
- **P1** Order requests: request → approve → ordered → received, with cost tracking per grant.
- **P1** Barcode scan to check in/out or "use up" an item (phone camera works).
- **P1** Vendor quick-add: paste a product URL or catalog # to fill fields.
- **P2** Budget dashboard by grant, project, or person.

## 3. Labels & printing

- **P0** Label designer: drag text, barcodes (Code128, DataMatrix, QR), dates, and fields onto a template.
- **P0** Presets for common cryo labels and tube tops.
- **P1** Direct printing to Brady, Zebra (ZPL), and DYMO printers; PDF sheets for normal printers.
- **P1** Batch print from a box or a search result.
- **P2** Small local "print agent" app so the web app can reach USB printers.

## 4. Samples & biology-specific records

- **P1** Sample types with custom fields: plasmids, strains, cell lines, antibodies, primers, oligos, tissues, patient samples.
- **P1** Plasmid/primer records with sequence upload (GenBank/FASTA) and a simple map viewer.
- **P1** Cell line passage tracking and mycoplasma test dates.
- **P2** Biosafety level and hazard tags per sample and per location.

## 5. Equipment & shared resources

- **P1** Equipment booking calendar (microscopes, PCR machines, hoods, centrifuges).
- **P1** Maintenance and calibration schedules with reminders.
- **P2** QR sticker on each machine linking to manual, SOP, and booking page.

## 6. Protocols & notes

- **P1** Protocol library with versions.
- **P2** Light lab notebook: link entries to the samples and reagents used.

## 7. Safety & compliance

- **P1** Chemical inventory with hazard classes and SDS links.
- **P1** Full audit log: who moved, used, or deleted what and when.
- **P2** Training records: who is trained on which equipment.
- **P2** Waste tracking and disposal logs.
- **P2** Reports for safety inspections.

## 8. People & permissions

- **P0** Users, labs (teams), and roles: admin, member, viewer.
- **P1** Sample ownership and handover when someone leaves the lab.
- **P1** Sharing across labs (core facilities, collaborators).
- **P2** SSO (Google, Microsoft, university login).

## 9. Quality of life

- **P0** Mobile-friendly UI for use at the freezer.
- **P1** CSV/Excel import and export (labs come from spreadsheets).
- **P1** Activity feed and notifications.
- **P2** Offline mode for basements with bad signal.
- **P2** AI helper: "where are my HEK293 stocks?", spreadsheet cleanup on import, label text suggestions.
- **P2** Public API and webhooks.

---

## Ideas for non-bio users

| Who | What they would use |
| --- | --- |
| Chemistry labs | Chemical inventory, hazard tags, SDS links, cabinet storage maps |
| Clinical / biobanks | Consent and patient-ID fields, chain of custody, strict audit logs |
| Materials / physics labs | Sample tracking, equipment booking, part inventory |
| Teaching labs | Kit inventory, student checkouts, prep lists per class |
| Core facilities | Booking, billing per user/lab, service requests |
| Food / QC labs | Lot tracking, expiry, retention samples |
| Makerspaces / hardware | Parts bins, tool checkout, labels |
| Small warehouses / restaurants | Shelf maps, stock levels, expiry, labels |

Keep the core generic ("location → container → item with custom fields") so
these groups can use it without bio-specific code.

---

## Suggested MVP (first release)

1. Login, labs, roles
2. Storage hierarchy + visual box grid
3. Samples and inventory items with custom fields
4. Search and "where is it?"
5. Label designer + PDF printing
6. CSV import/export
7. Audit log
