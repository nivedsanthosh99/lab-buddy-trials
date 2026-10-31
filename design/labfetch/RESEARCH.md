# LabFetch UI research notes (for set 2)

Short notes on what makes lab inventory software easy or hard for biologists,
and how each finding shaped the second set of concepts (11–20).

## What we found

| Finding | Evidence | Design response |
| --- | --- | --- |
| The biggest LIMS problems are poor adoption and poor ease of use, not missing features. | Astrix LIMS survey (2019); LabVantage notes most users use a small subset of functions daily. | Small task-first home (12); hide rarely used actions behind "More". |
| Physical location must be obvious to anyone; biobanks want graphical maps, not coordinate forms. | LIMS comparison guides; reviewers praise Freezerworks' visual cryotube positions. | Slot shown as a big code plus a map at every level (11, 13, 16); "Row C, 5th from left" in plain words. |
| People drop tools that make them enter data twice (bench and desk). | Kanza et al., *J. Cheminformatics* 2017: 74% worried about entering data in both places. | Scan now, fill in later queue (12, 16); paste a column from Excel (15). |
| Make the right action the easiest one. | Lab Manager, "Bridging the UX gap". | One primary button per screen; suggested next free slot (15, 16). |
| Gloved touch needs bigger targets: about 20 mm (vs 15 mm bare). | MIL-STD-1472 and Ray et al. touch-zone study (small sample). | Bench tablet uses ≥ 20 mm targets and a hyperlegible typeface (16). |
| Colour alone fails for colour-blind users (~8% of men). | Okabe & Ito colour-universal-design palette; Wong, *Nature Methods* 2011. | Okabe-Ito type colours plus a distinct shape per type, in every set-2 screen. |
| Numbers, IDs and positions should line up and be easy to read aloud. | Data-table design guides: monospace / tabular figures for codes and numbers. | Monospace with tabular figures for IDs, slots, concentrations, times; sans everywhere else. |
| Dark mode is not an inverted light mode. | Dark-UI guides: fewer surface shades, re-tested contrast, brighter accents. | Each concept defines its own dark palette and its own Okabe-Ito tints for dark. |
| Rigid tools break research workflows. | UK PSDI ELN guidance. | Only the name is required; defaults for everything else (15); custom fields stay optional. |
| Feature-rich tools get hard to use. | Clarkston LIMS case study: removing rarely used functions improved satisfaction. | Each set-2 concept focuses on one job instead of a general dashboard. |

## Set 2: one job per concept

| # | Concept | Job it is built for | Type |
| --- | --- | --- | --- |
| 11 | Workbench | Daily desk work on boxes | Geist + Geist Mono |
| 12 | Task-first home | "What are you here to do?" | IBM Plex Sans + Plex Mono |
| 13 | Freezer twin | Finding things physically, room → slot | Public Sans + JetBrains Mono |
| 14 | Pull list | Collect everything for an experiment in walking order | Instrument Sans + Spline Sans Mono |
| 15 | Bulk check-in | Paste a batch from Excel and see it fill the box | Hanken Grotesk + Fragment Mono |
| 16 | Bench tablet | Gloved use at the freezer | Atkinson Hyperlegible + Mono |
| 17 | History & family | Trust: who did what, and where it came from | Red Hat Text + Red Hat Mono |
| 18 | Space planner | Full freezers and failure plans | Schibsted Grotesk + Azeret Mono |
| 19 | Consumables & orders | Low stock → request → received, with a duplicate check | Figtree + Martian Mono |
| 20 | Lab setup & access | Groups, inherited rights, private QR codes | Onest + Ubuntu Sans Mono |

## Visual rules for set 2

- Flat surfaces, 1 px borders, small radii (3–8 px). No gradients, glass or soft drop shadows.
- Line icons on a 16 px grid. No emoji.
- One accent colour per concept, used only for the main action and the current selection.
- Brand mark: a sample label with a dog-eared corner (the "Lab" pun without a dog).

## Sources

- Astrix, LIMS Survey Summary Report (2019): https://astrixinc.com/wp-content/uploads/2019/04/LIMS-Survey-Summary-Report-Final.pdf
- LabVantage, on LIMS usability: https://www.labvantage.com/?p=3726
- Clarkston Consulting, clinical LIMS enhancement: https://clarkstonconsulting.com/insights/clinical-lims-enhancement/
- Lab Manager, "Bridging the UX gap": https://www.labmanager.com/bridging-the-ux-gap-what-labs-can-learn-from-great-software-design-34336
- Kanza et al., "Electronic lab notebooks: can they replace paper?" (J. Cheminformatics, 2017): https://limswiki.org/index.php/Journal:Electronic_lab_notebooks:_Can_they_replace_paper
- PSDI guidance on notebook adoption barriers: https://guidance.psdi.ac.uk/docusaurus-pages/docs/guidance/notebooks/barriers/
- Touch zone sizing with gloves (Ray et al.): https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi...........9465c900e5780072de7a168d106fd14d
- Nielsen Norman Group, touch target size: https://www.nngroup.com/articles/touch-target-size/
- Okabe-Ito palette reference: https://www.rdocumentation.org/packages/factoextra/versions/2.2.0/topics/factoextra_palette
- Freezerworks reviews (visual cryotube positions): https://trustradius.com/products/freezerworks/reviews
- Data table design patterns: https://bootcamp.uxdesign.cc/data-table-design-patterns-4e38188a0981
