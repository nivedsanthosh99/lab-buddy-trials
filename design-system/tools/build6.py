import pickle, sys, html
sys.path.insert(0, '/tmp/gen')
d = pickle.load(open('/tmp/gen/ds.pkl', 'rb')); globals().update(d)
ROOT = '/home/user/lab-buddy-trials/design-system'
E = lambda s: html.escape(str(s), quote=True)
MODES = ['light', 'dark', 'high-contrast-light', 'high-contrast-dark']
T = {'light': L, 'dark': D, 'high-contrast-light': HL, 'high-contrast-dark': HD}

# ---------------- README
r = []; w = r.append
w("# LabFetch Design System — Nitrile Comfort\n")
w("The design system for LabFetch. It is tuned for long sessions at the bench: light by default on warm off-white, "
  "soft charcoal text, Atkinson Hyperlegible fonts, a calm nitrile purple, 48 px touch targets for gloved hands, "
  "dark mode that follows the device, and a high-contrast theme.\n")
w("Research behind it: [branding](../docs/branding/README.md) · [logo marks](../docs/branding/lab-grid/README.md) · "
  "[20 design systems compared](../docs/branding/design-systems/README.md) · [why this scheme](../docs/branding/design-systems/COMFORT.md). "
  "Live specimen: [preview.html](preview.html).\n")
w("""## Files

| File | Use |
| --- | --- |
| [`tokens/labfetch.css`](tokens/labfetch.css) | All tokens as CSS variables (`--lf-*`), with light, dark, auto and high-contrast themes and base rules |
| [`tokens/tailwind.css`](tokens/tailwind.css) | Maps the tokens to shadcn/ui variables and Tailwind v4 utilities |
| [`tokens/tokens.json`](tokens/tokens.json) | The same tokens in W3C Design Tokens format, for Figma plugins or Style Dictionary |
| [`logo/`](logo/) | Icon, one-colour versions, wordmark lockup, empty-state illustration |
| [`preview.html`](preview.html) | Specimen page showing every token and component in each theme |

## Setup (React + Vite + Tailwind v4 + shadcn/ui)

```css
/* src/index.css */
@import "tailwindcss";
@import "../design-system/tokens/labfetch.css";
@import "../design-system/tokens/tailwind.css";
```

Bundle the two fonts with the app instead of loading them from Google Fonts. The app is self-hosted, so this avoids a third-party request, and the full font files support `slashed-zero`:

```bash
npm install @fontsource-variable/atkinson-hyperlegible-next @fontsource/atkinson-hyperlegible-mono
```

Themes are controlled on `<html>`:

| Setting | Attribute |
| --- | --- |
| Auto (default, follows the device) | none |
| Light / Dark | `data-theme="light"` / `data-theme="dark"` |
| High contrast | `data-contrast="high"` (also turns on automatically when the device asks for more contrast; opt out with `data-contrast="normal"`) |

## Principles
1. **Comfortable for hours.** Warm off-white backgrounds, charcoal text instead of black, strong colour only for small things that mean something.
2. **Readable at a glance, with gloves on.** 48 px touch targets, 16 px body text, fonts that tell 0/O and 1/l/I apart.
3. **Colour is never the only signal.** Status is always icon + word + colour.
4. **The app looks like the logo.** The box grid uses the logo's box colours, and the found slot is the only highlight on screen.
5. **Prints in black.** Labels and box maps never depend on colour.

## Colour

Semantic roles. Use these names in code, never raw hex values.
""")
w("| Token | Role | Light | Dark | High contrast (light / dark) |\n| --- | --- | --- | --- | --- |")
for k in ORDER:
    w(f"| `--lf-{k.replace('_','-')}` | {DESC.get(k,'')} | `{L[k]}` | `{D[k]}` | `{HL[k]}` / `{HD[k]}` |")
w("\nBox grid and brand colours are the same in every theme:\n")
w("| Token | Role | Value |\n| --- | --- | --- |")
roles = {'box': 'Box background (and logo tile)', 'box_slot': 'Filled slot', 'box_empty': 'Empty slot', 'found': 'Found / selected slot',
         'brand_coat': 'Labrador coat (logo only)', 'brand_ear': 'Labrador ear (logo only)', 'brand_nose': 'Labrador nose (logo only)'}
for k, v in {**BOX, **{'brand_'+k: v for k, v in BRAND.items()}}.items():
    w(f"| `--lf-{k.replace('_','-')}` | {roles[k]} | `{v}` |")
w("""
**Colour rules**
- One primary action per screen uses `primary`. Everything else is a secondary (outlined) button.
- Destructive actions use an outlined button with a danger icon and a confirm step, not a solid red button.
- `divider` is for decoration only. Inputs and controls use `outline`, which meets 3:1.
- Never put saturated red text on blue, or blue on red.

### Accessibility checks
Every pair below was computed with the WCAG 2.2 formula. Target is 4.5:1 for text (7:1 in high contrast) and 3:1 for borders, icons and the focus ring.
""")
w("| Pair | Light | Dark | HC light | HC dark |\n| --- | ---: | ---: | ---: | ---: |")
for name, tgt, vals, tg in CHECKS:
    w(f"| {name} | " + " | ".join(f"{vals[m]:.1f}" for m in MODES) + " |")
w(f"\nStatus colours under simulated colour blindness (Machado 2009), closest pair ΔE: light {cvd['light']:.3f}, dark {cvd['dark']:.3f}, "
  f"high contrast {cvd['high-contrast-light']:.3f} / {cvd['high-contrast-dark']:.3f}. Warning, success and danger differ in lightness as well as hue.\n")
w("""## Typography

| Role | Font |
| --- | --- |
| Interface text | **Atkinson Hyperlegible Next** |
| Sample IDs, locations, quantities, barcodes text | **Atkinson Hyperlegible Mono** |

Both had the best look-alike-character scores of 47 fonts tested (0/O, 1/l/I, 8/B, 5/S, 2/Z at 14 px).
""")
w("| Token | Size | Line height | Weight | Use |\n| --- | ---: | ---: | ---: | --- |")
use = {'caption': 'Timestamps, helper text', 'small': 'Table cells, chips, secondary info', 'body': 'Default text', 'lead': 'Intro text, high-contrast body',
       'h3': 'Card and section titles', 'h2': 'Page sections', 'h1': 'Page titles', 'display': 'Empty-state and onboarding headlines'}
for n, px, lh, wt in TYPE:
    w(f"| `--lf-text-{n}` | {px}px | {lh} | {wt} | {use[n]} |")
w("""
**Type rules**
- Never go below 12 px. Body text is 16 px (18 px in high contrast).
- Numbers in tables use tabular figures (`tabular-nums`, set by default on `table`).
- Mono text always has `slashed-zero` on (set by default on `code` and `.lf-mono`).
- Keep lines under about 75 characters in long text.
- Use sentence case for buttons and headings: "Take out", not "TAKE OUT".

## Space, size and shape
""")
w("| Token | Value |\n| --- | --- |")
for k, v in SPACE.items(): w(f"| `--lf-space-{k}` | {v}px |")
for k, v in RADIUS.items(): w(f"| `--lf-radius-{k}` | {v}px |")
for k, v in SIZE.items(): w(f"| `--lf-size-{k}` | {v}px |")
w(f"""
- 4 px grid. Default gap inside cards is 16 px; between cards 24 px.
- **Touch targets are 48 px minimum** (56 px in high contrast), with at least 8 px between targets. Use `target-compact` (40 px) only in dense desktop tables, never on the freezer-side phone screens.
- Radius: 12 px for cards, inputs and buttons; 6 px for chips inside cards and box slots; full for pills.
- Elevation: light mode uses soft shadows; dark mode uses lighter surfaces (`surface-raised`) because shadows don't show on dark backgrounds.

## Motion
- Durations: {MOTION['fast']} (hover, press), {MOTION['base']} (menus, toasts), {MOTION['slow']} (dialogs, the found-slot pulse). Easing `{MOTION['ease']}`.
- The found slot pulses once when a search lands on it. Nothing loops.
- Everything respects `prefers-reduced-motion`.

## Components

| Component | Spec |
| --- | --- |
| **Primary button** | `primary` fill, `on-primary` text, 48 px tall, radius 12, weight 700. One per screen. |
| **Secondary button** | `surface` fill, 1.5 px `outline` border, `text` colour. |
| **Danger action** | Secondary button with danger icon + `danger-text` label, always followed by a confirm step with Undo. |
| **Input / search** | 48 px tall, `surface` fill, 1.5 px `outline` border, focus = 3 px `primary` ring. Labels above the field, never placeholder-only. |
| **Status chip** | `*-bg` fill, `*-text` label, icon first: ✓ In stock · ! Low stock · ✕ Expired · i Info. |
| **Item row** | Name in body weight 700, location path in mono `small` `muted`, short ID in a mono `info` chip on the right. |
| **Box grid** | `box` background, `box-slot` filled, `box-empty` empty, `found` with a 2 px `found` ring offset by 2 px. Slot labels (A1…) in mono `caption`. |
| **Empty state** | Pop-up Box illustration, one sentence, one primary action. |
| **Printed label** | Black on white only, mono ID in bold, QR code, name in sans. Nothing depends on colour. |

## Logo
""")
w("| File | Use |\n| --- | --- |")
for f, desc in LOGOS.items(): w(f"| [`logo/{f}`](logo/{f}) | {desc} |")
w("""
- **Lab in the Slot** is the app icon, favicon and header mark. **Pop-up Box** is only for empty states and onboarding.
- Keep clear space of at least a quarter of the icon's width on every side. Minimum size 16 px.
- Don't recolour the dog, rotate the mark, add effects, or put the full-colour icon on a busy photo (use the one-colour versions).
- Forks may use the code but not the name or logo (add a trademark note to the README).

## Voice
- Short, plain and specific: "Found in Freezer 2 › Box 4 › B3", not "Your search returned 1 result".
- A little warmth in empty states and success messages ("Good find!"), none in errors.
- Errors say what happened and what to do: "That slot is taken by pUC19-GFP. Pick another slot or move it."
""")
open(f'{ROOT}/README.md', 'w').write("\n".join(r))

# ---------------- preview.html
css = open(f'{ROOT}/tokens/labfetch.css').read()
logo_icon = open(f'{ROOT}/logo/labfetch-icon.svg').read().split('\n')[0]
logo_pop = open(f'{ROOT}/logo/labfetch-empty-state.svg').read().split('\n')[0]
mono_b = open(f'{ROOT}/logo/labfetch-icon-mono-black.svg').read().split('\n')[0]
mono_w = open(f'{ROOT}/logo/labfetch-icon-mono-white.svg').read().split('\n')[0]
sw = "".join(f'<li><span class="chip" style="background:var(--lf-{k.replace("_","-")})"></span><code>--lf-{k.replace("_","-")}</code><em>{E(DESC.get(k,""))}</em></li>' for k in ORDER) + \
     "".join(f'<li><span class="chip" style="background:var(--lf-{k.replace("_","-")})"></span><code>--lf-{k.replace("_","-")}</code><em>{E(v)}</em></li>' for k, v in {'box': 'Box background', 'box_slot': 'Filled slot', 'box_empty': 'Empty slot', 'found': 'Found slot'}.items())
types = "".join(f'<div class="tr"><code>{n} · {px}/{round(px*lh)}</code><span style="font-size:var(--lf-text-{n});line-height:var(--lf-leading-{n});font-weight:{wt}">Find any tube in seconds</span></div>' for n, px, lh, wt in TYPE)
cells = []
filled = {(0,0),(0,1),(0,2),(0,4),(0,5),(1,0),(1,1),(1,2),(1,4),(2,0),(2,1),(2,3),(3,0),(3,2),(3,5),(4,1),(5,0),(5,4)}
for rr in range(6):
    for c in range(8):
        cls = 'found' if (rr, c) == (1, 3) else ('fill' if (rr, c) in filled else '')
        cells.append(f'<i class="{cls}" title="{"ABCDEF"[rr]}{c+1}"></i>')
chk_rows = "".join(f'<tr><td>{E(n)}</td>' + "".join(f'<td class="num">{v[m]:.1f}</td>' for m in MODES) + '</tr>' for n, t, v, tg in CHECKS)
page = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>LabFetch Design System</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;700&family=Atkinson+Hyperlegible+Next:wght@400;700&display=swap">
<style>
{css}
/* ---- specimen layout (uses only the tokens above). Layout: sticky theme bar, then token sections and a component sheet. ---- */
* {{ box-sizing: border-box; }}
body {{ margin: 0; }}
.bar {{ position: sticky; top: 0; z-index: 5; background: var(--lf-surface-raised); border-bottom: 1px solid var(--lf-divider); box-shadow: var(--lf-shadow-sm); }}
.bar-in {{ max-width: 1180px; margin: 0 auto; padding: var(--lf-space-3) var(--lf-space-4); display: flex; flex-wrap: wrap; gap: var(--lf-space-3) var(--lf-space-6); align-items: center; }}
.brand {{ display: flex; align-items: center; gap: var(--lf-space-3); font-weight: 700; font-size: var(--lf-text-h3); flex: 1; min-width: 220px; }}
.brand svg {{ width: 36px; height: 36px; }}
.seg {{ display: inline-flex; border: 1.5px solid var(--lf-outline); border-radius: var(--lf-radius-full); overflow: hidden; }}
.seg button {{ font: inherit; font-size: var(--lf-text-small); font-weight: 700; color: var(--lf-text); background: var(--lf-surface); border: 0; padding: 0 var(--lf-space-4); min-height: 40px; cursor: pointer; }}
.seg button[aria-pressed="true"] {{ background: var(--lf-primary); color: var(--lf-on-primary); }}
.wrap {{ max-width: 1180px; margin: 0 auto; padding: var(--lf-space-10) var(--lf-space-4) var(--lf-space-16); display: grid; gap: var(--lf-space-10); }}
h1 {{ font-size: var(--lf-text-h1); line-height: var(--lf-leading-h1); margin: 0; text-wrap: balance; }}
h2 {{ font-size: var(--lf-text-h2); line-height: var(--lf-leading-h2); margin: 0 0 var(--lf-space-4); }}
h3 {{ font-size: var(--lf-text-h3); line-height: var(--lf-leading-h3); margin: 0 0 var(--lf-space-3); }}
.lede {{ color: var(--lf-muted); font-size: var(--lf-text-lead); max-width: 70ch; margin: var(--lf-space-3) 0 0; }}
.card {{ background: var(--lf-surface); border: 1px solid var(--lf-divider); border-radius: var(--lf-radius-lg); padding: var(--lf-space-6); box-shadow: var(--lf-shadow-sm); }}
.grid2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: var(--lf-space-6); }}
.logos {{ display: flex; flex-wrap: wrap; gap: var(--lf-space-6); align-items: end; }}
.logos figure {{ margin: 0; display: grid; gap: var(--lf-space-2); justify-items: center; font-size: var(--lf-text-caption); color: var(--lf-muted); }}
.logos .tile {{ padding: var(--lf-space-3); border-radius: var(--lf-radius-md); border: 1px solid var(--lf-divider); }}
.sw {{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--lf-space-2) var(--lf-space-6); }}
.sw li {{ display: grid; grid-template-columns: 36px 1fr; column-gap: var(--lf-space-3); align-items: center; }}
.sw .chip {{ width: 36px; height: 36px; border-radius: var(--lf-radius-sm); box-shadow: inset 0 0 0 1px var(--lf-divider); grid-row: span 2; }}
.sw code {{ font-size: var(--lf-text-small); }}
.sw em {{ font-style: normal; font-size: var(--lf-text-caption); color: var(--lf-muted); }}
.tr {{ display: grid; grid-template-columns: 150px 1fr; gap: var(--lf-space-4); align-items: baseline; padding: var(--lf-space-2) 0; border-bottom: 1px solid var(--lf-divider); }}
.tr code {{ color: var(--lf-muted); font-size: var(--lf-text-small); }}
.glyphs {{ display: flex; flex-wrap: wrap; gap: var(--lf-space-8); font-size: var(--lf-text-h2); margin-top: var(--lf-space-4); }}
.glyphs small {{ display: block; font-size: var(--lf-text-caption); color: var(--lf-muted); font-family: var(--lf-font-sans); }}
.btns {{ display: flex; flex-wrap: wrap; gap: var(--lf-space-3); }}
.btn {{ font: inherit; font-weight: 700; min-height: var(--lf-size-target); padding: 0 var(--lf-space-6); border-radius: var(--lf-radius-md); cursor: pointer; transition: background var(--lf-duration-fast) var(--lf-ease); display: inline-flex; align-items: center; gap: var(--lf-space-2); }}
.btn-primary {{ background: var(--lf-primary); color: var(--lf-on-primary); border: 0; }}
.btn-secondary {{ background: var(--lf-surface); color: var(--lf-text); border: 1.5px solid var(--lf-outline); }}
.btn-secondary:hover {{ background: var(--lf-subtle); }}
.btn-danger {{ background: var(--lf-surface); color: var(--lf-danger-text); border: 1.5px solid var(--lf-danger); }}
.btn[disabled] {{ opacity: .5; cursor: not-allowed; }}
.field {{ display: grid; gap: var(--lf-space-2); max-width: 420px; }}
.field label {{ font-weight: 700; font-size: var(--lf-text-small); }}
.field input {{ font: inherit; min-height: var(--lf-size-input-height); padding: 0 var(--lf-space-4); background: var(--lf-surface); color: var(--lf-text); border: 1.5px solid var(--lf-outline); border-radius: var(--lf-radius-md); }}
.field .help {{ font-size: var(--lf-text-caption); color: var(--lf-muted); }}
.chips {{ display: flex; flex-wrap: wrap; gap: var(--lf-space-2); }}
.st {{ font-size: var(--lf-text-small); font-weight: 700; padding: var(--lf-space-1) var(--lf-space-3); border-radius: var(--lf-radius-full); }}
.st-success {{ background: var(--lf-success-bg); color: var(--lf-success-text); }} .st-warning {{ background: var(--lf-warning-bg); color: var(--lf-warning-text); }}
.st-danger {{ background: var(--lf-danger-bg); color: var(--lf-danger-text); }} .st-info {{ background: var(--lf-info-bg); color: var(--lf-info-text); }}
.row {{ display: flex; justify-content: space-between; align-items: center; gap: var(--lf-space-3); padding: var(--lf-space-3) var(--lf-space-4); border: 1px solid var(--lf-divider); border-radius: var(--lf-radius-md); background: var(--lf-surface); }}
.row + .row {{ margin-top: var(--lf-space-2); }}
.row:hover {{ background: var(--lf-subtle); }}
.row b {{ display: block; }}
.row .path {{ font-family: var(--lf-font-mono); font-size: var(--lf-text-small); color: var(--lf-muted); }}
.id {{ font-family: var(--lf-font-mono); font-variant-numeric: slashed-zero; font-size: var(--lf-text-small); background: var(--lf-info-bg); color: var(--lf-info-text); padding: 2px var(--lf-space-2); border-radius: var(--lf-radius-sm); white-space: nowrap; }}
.box {{ background: var(--lf-box); border-radius: var(--lf-radius-md); padding: var(--lf-space-3); display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; max-width: 420px; }}
.box i {{ aspect-ratio: 1; border-radius: var(--lf-radius-sm); background: var(--lf-box-empty); }}
.box i.fill {{ background: var(--lf-box-slot); }}
.box i.found {{ background: var(--lf-found); box-shadow: 0 0 0 2px var(--lf-box), 0 0 0 4px var(--lf-found); }}
.empty {{ display: flex; gap: var(--lf-space-4); align-items: center; border: 1.5px dashed var(--lf-outline); border-radius: var(--lf-radius-lg); padding: var(--lf-space-4); }}
.empty svg {{ width: 88px; height: 88px; flex: none; }}
.empty p {{ margin: 0 0 var(--lf-space-3); color: var(--lf-muted); }}
.label {{ background: #FFFFFF; color: #000000; border: 1px solid #000000; border-radius: 4px; width: 300px; padding: 10px 12px; display: grid; grid-template-columns: 1fr 64px; gap: 10px; font-family: var(--lf-font-sans); }}
.label .lid {{ font-family: var(--lf-font-mono); font-variant-numeric: slashed-zero; font-weight: 700; font-size: 20px; }}
.label small {{ font-size: 11px; display: block; }}
.qr {{ width: 64px; height: 64px; background: conic-gradient(#000 25%, #fff 0 50%, #000 0 75%, #fff 0) 0 0/16px 16px; outline: 4px solid #000; outline-offset: -4px; }}
.toast {{ display: flex; gap: var(--lf-space-3); align-items: center; background: var(--lf-surface-raised); border: 1px solid var(--lf-divider); box-shadow: var(--lf-shadow-md); border-radius: var(--lf-radius-md); padding: var(--lf-space-3) var(--lf-space-4); max-width: 420px; }}
.toast b {{ color: var(--lf-success-text); }}
.toast a {{ margin-left: auto; color: var(--lf-primary); font-weight: 700; }}
table {{ border-collapse: collapse; width: 100%; font-size: var(--lf-text-small); }}
th, td {{ text-align: left; padding: var(--lf-space-2); border-bottom: 1px solid var(--lf-divider); }}
th {{ color: var(--lf-muted); font-weight: 700; }}
td.num, th.num {{ text-align: right; }}
.tbl {{ overflow-x: auto; }}
.rules {{ margin: 0; padding-left: var(--lf-space-6); display: grid; gap: var(--lf-space-2); max-width: 75ch; }}
.space {{ display: flex; align-items: end; gap: var(--lf-space-4); flex-wrap: wrap; }}
.space > div > div {{ background: var(--lf-primary); opacity: .85; border-radius: 2px; }}
.space span {{ display: block; font-size: var(--lf-text-caption); color: var(--lf-muted); text-align: center; margin-top: var(--lf-space-1); }}
@media (max-width: 860px) {{ .grid2 {{ grid-template-columns: 1fr; }} .tr {{ grid-template-columns: 1fr; gap: 0; }} }}
</style></head>
<body>
<div class="bar"><div class="bar-in">
  <div class="brand">{logo_icon}LabFetch design system</div>
  <div class="seg" id="g-theme" role="group" aria-label="Theme"><button type="button" id="t-auto" aria-pressed="true">Auto</button><button type="button" id="t-light" aria-pressed="false">Light</button><button type="button" id="t-dark" aria-pressed="false">Dark</button></div>
  <div class="seg" id="g-contrast" role="group" aria-label="Contrast"><button type="button" id="c-normal" aria-pressed="true">Standard</button><button type="button" id="c-high" aria-pressed="false">High contrast</button></div>
</div></div>
<main class="wrap">
<header><h1>Nitrile Comfort</h1><p class="lede">Built for long sessions at the bench: warm off-white, charcoal text, Atkinson Hyperlegible, a calm nitrile purple and 48 px targets for gloved hands. Use the buttons above to see every theme. This page is styled entirely with the system's own tokens.</p></header>

<section class="card"><h2>Logo</h2><div class="logos">
  <figure><div class="tile" style="background:var(--lf-bg)">{logo_icon.replace('<svg ', '<svg width="96" height="96" ')}</div>App icon</figure>
  <figure><div class="tile" style="background:var(--lf-bg)">{logo_icon.replace('<svg ', '<svg width="32" height="32" ')}{logo_icon.replace('<svg ', '<svg width="16" height="16" ')}</div>32 and 16 px</figure>
  <figure><div class="tile" style="background:#fff">{mono_b.replace('<svg ', '<svg width="64" height="64" ')}</div>Black only (labels)</figure>
  <figure><div class="tile" style="background:#000">{mono_w.replace('<svg ', '<svg width="64" height="64" ')}</div>Reversed</figure>
  <figure><div class="tile" style="background:var(--lf-bg)">{logo_pop.replace('<svg ', '<svg width="96" height="96" ')}</div>Empty states</figure>
</div></section>

<section class="card"><h2>Colour</h2><ul class="sw">{sw}</ul></section>

<section class="grid2">
  <div class="card"><h2>Type</h2>{types}
    <div class="glyphs"><div>Il1 O0 8B 5S<small>Atkinson Hyperlegible Next</small></div><div class="lf-mono">LF-70Q1 Il1<small>Atkinson Hyperlegible Mono</small></div></div></div>
  <div class="card"><h2>Space and size</h2>
    <div class="space">{"".join(f'<div><div style="width:{v}px;height:{v}px"></div><span>{k}</span></div>' for k, v in SPACE.items() if v <= 48)}</div>
    <h3 style="margin-top:var(--lf-space-6)">Radius</h3>
    <div class="btns">{"".join(f'<div style="width:72px;height:48px;border:1.5px solid var(--lf-outline);border-radius:var(--lf-radius-{k});display:grid;place-items:center;font-size:var(--lf-text-caption)">{k}</div>' for k in RADIUS)}</div>
    <h3 style="margin-top:var(--lf-space-6)">Touch target</h3>
    <p style="margin:0;color:var(--lf-muted)">48 px minimum (56 px in high contrast), 8 px apart. Gloved fingers are less precise than bare ones.</p></div>
</section>

<section class="card"><h2>Components</h2><div class="grid2">
  <div style="display:grid;gap:var(--lf-space-6);align-content:start">
    <div><h3>Buttons</h3><div class="btns"><button type="button" class="btn btn-primary">Take out</button><button type="button" class="btn btn-secondary">Move</button><button type="button" class="btn btn-danger">✕ Dispose</button><button type="button" class="btn btn-secondary" disabled>Print</button></div></div>
    <div class="field"><label for="f1">Search samples</label><input id="f1" value="pUC19"><span class="help">Name, ID, notes or custom fields</span></div>
    <div><h3>Status</h3><div class="chips"><span class="st st-success">✓ In stock</span><span class="st st-warning">! Low stock</span><span class="st st-danger">✕ Expired</span><span class="st st-info">i Shared</span></div></div>
    <div><h3>Search results</h3>
      <div class="row"><div><b>pUC19-GFP</b><span class="path">−80 #2 › Box 4 › B4</span></div><span class="id">LF-70Q1</span></div>
      <div class="row"><div><b>pUC19-mCherry</b><span class="path">−80 #2 › Box 4 › B5</span></div><span class="id">LF-8B5S</span></div></div>
    <div class="toast"><b>✓ Good find!</b><span>Took out pUC19-GFP</span><a href="#undo">Undo</a></div>
  </div>
  <div style="display:grid;gap:var(--lf-space-6);align-content:start">
    <div><h3>Box view</h3><div class="box">{"".join(cells)}</div></div>
    <div class="empty">{logo_pop}<div><b>No boxes yet</b><p>Add a box, then paste a column from Excel to fill it.</p><button type="button" class="btn btn-primary">Add your first box</button></div></div>
    <div><h3>Printed label (always black on white)</h3><div class="label"><div><div class="lid">LF-70Q1</div><b>pUC19-GFP</b><small>50 ng/µL · NK · 2026-10-31</small></div><div class="qr" aria-hidden="true"></div></div></div>
  </div>
</div></section>

<section class="card"><h2>Accessibility checks</h2><div class="tbl"><table>
<thead><tr><th>Pair</th><th class="num">Light</th><th class="num">Dark</th><th class="num">HC light</th><th class="num">HC dark</th></tr></thead><tbody>{chk_rows}</tbody></table></div>
<p style="color:var(--lf-muted);margin:var(--lf-space-3) 0 0">WCAG 2.2 contrast ratios. Targets: 4.5:1 text (7:1 in high contrast), 3:1 borders, icons and focus ring. All pass. Status colours stay distinct under simulated colour blindness (closest ΔE {min(cvd.values()):.3f}).</p></section>

<section class="card"><h2>Rules</h2><ol class="rules">
<li>One primary button per screen. Everything else is secondary.</li>
<li>Status is always icon + word + colour.</li>
<li>Mono font for IDs, locations, quantities and barcode text, with a slashed zero.</li>
<li>The found slot is the only highlight on a screen.</li>
<li>Destructive actions are outlined, confirmed and undoable.</li>
<li>Labels and box maps print in black only.</li>
<li>No pure white backgrounds and no pure black text. No pure black in dark mode.</li>
</ol></section>
</main>
<script>
const root = document.documentElement;
function press(group, id) {{ document.querySelectorAll(group + ' button').forEach(b => b.setAttribute('aria-pressed', String(b.id === id))); }}
const segs = document.querySelectorAll('.seg');
document.getElementById('t-auto').onclick = () => {{ root.removeAttribute('data-theme'); press('#g-theme', 't-auto'); }};
document.getElementById('t-light').onclick = () => {{ root.setAttribute('data-theme', 'light'); press('#g-theme', 't-light'); }};
document.getElementById('t-dark').onclick = () => {{ root.setAttribute('data-theme', 'dark'); press('#g-theme', 't-dark'); }};
document.getElementById('c-normal').onclick = () => {{ root.setAttribute('data-contrast', 'normal'); press('#g-contrast', 'c-normal'); }};
document.getElementById('c-high').onclick = () => {{ root.setAttribute('data-contrast', 'high'); press('#g-contrast', 'c-high'); }};
</script>
</body></html>'''
open(f'{ROOT}/preview.html', 'w').write(page)
print('ok')
