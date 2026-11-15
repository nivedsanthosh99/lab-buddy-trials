import os, sys, json, io, contextlib
sys.path.insert(0, '/tmp/gen')
from color import oklch, contrast, lum, sim, dE
from comfort import TOK
from systems import SYS, DEF_STATUS
from data2 import M
ROOT = '/home/user/lab-buddy-trials/design-system'
for d in ('tokens', 'logo'): os.makedirs(f'{ROOT}/{d}', exist_ok=True)

L, D, MK = dict(TOK['light']), dict(TOK['dark']), TOK['mark']
L['surface_raised'] = oklch(.992, .006, 85); D['surface_raised'] = oklch(.285, .012, 285)
L['subtle'] = oklch(.935, .012, 85); D['subtle'] = oklch(.29, .011, 285)
HL, HD = dict(SYS[18]['tokens']['light']), dict(SYS[18]['tokens']['dark'])
HL['surface_raised'], HD['surface_raised'] = HL['surface'], oklch(.27, .004, 250)
HL['subtle'], HD['subtle'] = oklch(.92, 0, 0), oklch(.28, 0, 0)
MODES = {'light': L, 'dark': D, 'high-contrast-light': HL, 'high-contrast-dark': HD}
ORDER = ['bg', 'surface', 'surface_raised', 'subtle', 'text', 'muted', 'divider', 'outline', 'primary', 'on_primary',
         'success', 'success_bg', 'success_text', 'warning', 'warning_bg', 'warning_text',
         'danger', 'danger_bg', 'danger_text', 'info', 'info_bg', 'info_text']
DESC = {'bg': 'Page background', 'surface': 'Cards, lists, inputs', 'surface_raised': 'Menus, popovers, dialogs',
        'subtle': 'Hover and selected rows', 'text': 'Body text', 'muted': 'Secondary text, captions',
        'divider': 'Decorative lines (not for inputs)', 'outline': 'Input and button borders (3:1)',
        'primary': 'Main actions, links, focus ring', 'on_primary': 'Text on primary'}
for k in DEF_STATUS:
    DESC[k] = f'{k.title()} icon and indicator'; DESC[k+'_bg'] = f'{k.title()} chip background'; DESC[k+'_text'] = f'{k.title()} chip text'
BOX = {'box': MK['tile'], 'box_slot': MK['slot'], 'box_empty': MK['empty'], 'found': MK['found']}
BRAND = {'coat': '#E8B84A', 'ear': '#B9852A', 'nose': '#2B2118'}

FONT = {'sans': '"Atkinson Hyperlegible Next", system-ui, -apple-system, "Segoe UI", sans-serif',
        'mono': '"Atkinson Hyperlegible Mono", ui-monospace, "SFMono-Regular", Menlo, monospace'}
TYPE = [('caption', 12, 1.45, 400), ('small', 14, 1.5, 400), ('body', 16, 1.55, 400), ('lead', 18, 1.55, 400),
        ('h3', 20, 1.35, 700), ('h2', 24, 1.3, 700), ('h1', 30, 1.2, 700), ('display', 36, 1.15, 700)]
SPACE = {'1': 4, '2': 8, '3': 12, '4': 16, '5': 20, '6': 24, '8': 32, '10': 40, '12': 48, '16': 64}
RADIUS = {'sm': 6, 'md': 12, 'lg': 16, 'full': 9999}
SIZE = {'target': 48, 'target-compact': 40, 'target-large': 56, 'input-height': 48, 'icon': 20}
MOTION = {'fast': '120ms', 'base': '200ms', 'slow': '320ms', 'ease': 'cubic-bezier(0.2, 0, 0, 1)'}
SHADOW = {'light': {'sm': '0 1px 2px rgb(45 45 53 / 0.06)', 'md': '0 4px 12px rgb(45 45 53 / 0.08)', 'lg': '0 12px 32px rgb(45 45 53 / 0.12)'},
          'dark': {'sm': '0 1px 2px rgb(0 0 0 / 0.4)', 'md': '0 4px 12px rgb(0 0 0 / 0.45)', 'lg': '0 12px 32px rgb(0 0 0 / 0.5)'}}

def var(k): return '--lf-' + k.replace('_', '-')
def colors_block(t, ind='  '): return "\n".join(f"{ind}{var(k)}: {t[k]};" for k in ORDER)

# ---------- labfetch.css
static = "\n".join([f"  --lf-font-sans: {FONT['sans']};", f"  --lf-font-mono: {FONT['mono']};"] +
    [f"  --lf-text-{n}: {px/16:.3f}rem;\n  --lf-leading-{n}: {lh};\n  --lf-weight-{n}: {w};" for n, px, lh, w in TYPE] +
    [f"  --lf-space-{k}: {v/16:.3f}rem;" for k, v in SPACE.items()] +
    [f"  --lf-radius-{k}: {v}px;" for k, v in RADIUS.items()] +
    [f"  --lf-size-{k}: {v}px;" for k, v in SIZE.items()] +
    [f"  --lf-duration-{k}: {v};" for k, v in MOTION.items() if k != 'ease'] + [f"  --lf-ease: {MOTION['ease']};"] +
    [f"  {var(k)}: {v};" for k, v in {**BOX, **{'brand_'+k: v for k, v in BRAND.items()}}.items()])
def shadows(m): return "\n".join(f"  --lf-shadow-{k}: {v};" for k, v in SHADOW[m].items())
css = f"""/*
 * LabFetch design system — Nitrile Comfort
 * Tokens for every theme. Import once, then use var(--lf-*).
 *   Light (default) · Dark (follows the device, or data-theme="dark")
 *   High contrast: add data-contrast="high" to <html> (works with light and dark)
 * Generated from design-system/tokens/tokens.json. Every colour pair is checked against WCAG 2.2 (see README).
 */
:root {{
{static}
{colors_block(L)}
{shadows('light')}
  color-scheme: light;
}}
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme="light"]) {{
{colors_block(D, '    ')}
{chr(10).join('  '+l for l in shadows('dark').splitlines())}
    color-scheme: dark;
  }}
}}
:root[data-theme="dark"] {{
{colors_block(D)}
{shadows('dark')}
  color-scheme: dark;
}}
:root[data-contrast="high"] {{
{colors_block(HL)}
  --lf-text-body: 1.125rem;
  --lf-size-target: 56px;
  --lf-size-input-height: 56px;
}}
@media (prefers-color-scheme: dark) {{
  :root[data-contrast="high"]:not([data-theme="light"]) {{
{colors_block(HD, '    ')}
  }}
}}
:root[data-contrast="high"][data-theme="dark"] {{
{colors_block(HD)}
}}
@media (prefers-contrast: more) {{
  :root:not([data-contrast="normal"]) {{
{colors_block(HL, '    ')}
  }}
}}

/* Base rules every screen gets */
html {{ font-family: var(--lf-font-sans); font-size: 100%; }}
body {{ background: var(--lf-bg); color: var(--lf-text); font-size: var(--lf-text-body); line-height: var(--lf-leading-body); }}
code, kbd, .lf-mono {{ font-family: var(--lf-font-mono); font-variant-numeric: slashed-zero; }}
table, .lf-numeric {{ font-variant-numeric: tabular-nums; }}
:focus-visible {{ outline: 3px solid var(--lf-primary); outline-offset: 2px; }}
@media (prefers-reduced-motion: reduce) {{
  *, *::before, *::after {{ animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }}
}}
"""
open(f'{ROOT}/tokens/labfetch.css', 'w').write(css)

# ---------- shadcn/ui + Tailwind v4 bridge
SHAD = {'background': 'bg', 'foreground': 'text', 'card': 'surface', 'card-foreground': 'text', 'popover': 'surface-raised',
        'popover-foreground': 'text', 'primary': 'primary', 'primary-foreground': 'on-primary', 'secondary': 'subtle',
        'secondary-foreground': 'text', 'muted': 'subtle', 'muted-foreground': 'muted', 'accent': 'subtle', 'accent-foreground': 'text',
        'destructive': 'danger', 'border': 'divider', 'input': 'outline', 'ring': 'primary'}
tw = f"""/*
 * LabFetch → Tailwind v4 + shadcn/ui bridge.
 * In your main CSS:  @import "tailwindcss";  @import "./labfetch.css";  @import "./tailwind.css";
 * shadcn components read the standard variables below; LabFetch-only colours get their own utilities
 * (bg-found, bg-box, text-success, bg-warning-bg ...).
 */
:root {{
{chr(10).join(f'  --{k}: var(--lf-{v});' for k, v in SHAD.items())}
  --radius: var(--lf-radius-md);
}}
@theme inline {{
{chr(10).join(f'  --color-{k}: var(--{k});' for k in SHAD)}
{chr(10).join(f'  --color-{k.replace("_","-")}: var({var(k)});' for k in ORDER if k[:4] in ('succ','warn','dang','info'))}
{chr(10).join(f'  --color-{k.replace("_","-")}: var({var(k)});' for k in BOX)}
  --font-sans: var(--lf-font-sans);
  --font-mono: var(--lf-font-mono);
  --radius-sm: var(--lf-radius-sm);
  --radius-md: var(--lf-radius-md);
  --radius-lg: var(--lf-radius-lg);
{chr(10).join(f'  --text-{n}: var(--lf-text-{n});' for n, *_ in TYPE)}
  --spacing-target: var(--lf-size-target);
}}
"""
open(f'{ROOT}/tokens/tailwind.css', 'w').write(tw)

# ---------- tokens.json (W3C design-tokens format)
def colgroup(t): return {k.replace('_', '-'): {'$type': 'color', '$value': t[k], '$description': DESC.get(k, '')} for k in ORDER}
tokens = {
  '$description': 'LabFetch design system: Nitrile Comfort. W3C Design Tokens format; one colour group per theme.',
  'color': {'light': colgroup(L), 'dark': colgroup(D), 'high-contrast-light': colgroup(HL), 'high-contrast-dark': colgroup(HD),
            'box': {k.replace('_', '-'): {'$type': 'color', '$value': v} for k, v in BOX.items()},
            'brand': {k: {'$type': 'color', '$value': v} for k, v in BRAND.items()}},
  'font': {'family': {k: {'$type': 'fontFamily', '$value': v} for k, v in FONT.items()},
           'size': {n: {'$type': 'dimension', '$value': f'{px}px'} for n, px, _, _ in TYPE},
           'line-height': {n: {'$type': 'number', '$value': lh} for n, _, lh, _ in TYPE},
           'weight': {n: {'$type': 'fontWeight', '$value': w} for n, _, _, w in TYPE}},
  'space': {k: {'$type': 'dimension', '$value': f'{v}px'} for k, v in SPACE.items()},
  'radius': {k: {'$type': 'dimension', '$value': f'{v}px'} for k, v in RADIUS.items()},
  'size': {k: {'$type': 'dimension', '$value': f'{v}px'} for k, v in SIZE.items()},
  'duration': {k: {'$type': 'duration', '$value': v} for k, v in MOTION.items() if k != 'ease'},
  'easing': {'standard': {'$type': 'cubicBezier', '$value': [0.2, 0, 0, 1]}},
  'shadow': {m: {k: {'$type': 'shadow', '$value': v} for k, v in g.items()} for m, g in SHADOW.items()},
}
json.dump(tokens, open(f'{ROOT}/tokens/tokens.json', 'w'), indent=2)

# ---------- logos
def svg(body, size=None, label='LabFetch'):
    wh = f' width="{size}" height="{size}"' if size else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"{wh} role="img" aria-label="{label}"><title>{label}</title>{body}</svg>\n'
def recolor(s, tile, slot, found, coat='#E8B84A', ear='#B9852A', nose='#2B2118'):
    return s.replace('#0F1B2D', tile).replace('#3A4A63', slot).replace('__HL__', found).replace('#E8B84A', coat).replace('#B9852A', ear).replace('#2B2118', nose)
lab, pop = M[0]['svg'], M[12]['svg']
LOGOS = {
  'labfetch-icon.svg': ('App icon and favicon (full colour)', recolor(lab, MK['tile'], MK['slot'], MK['found'])),
  'labfetch-icon-mono-black.svg': ('One colour, for black-only label printers', recolor(lab, '#000000', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#000000')),
  'labfetch-icon-mono-white.svg': ('One colour, reversed, for dark photos or dark backgrounds', recolor(lab, '#FFFFFF', '#000000', '#000000', '#000000', '#000000', '#FFFFFF')),
  'labfetch-empty-state.svg': ('Pop-up Box illustration for empty states and onboarding', recolor(pop, MK['tile'], MK['slot'], MK['found'])),
}
for f, (_, body) in LOGOS.items(): open(f'{ROOT}/logo/{f}', 'w').write(svg(body))
word = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 120" role="img" aria-label="LabFetch"><title>LabFetch</title>'
        f'<g>{recolor(lab, MK["tile"], MK["slot"], MK["found"])}</g>'
        f'<text x="140" y="80" font-family="Atkinson Hyperlegible Next, Atkinson Hyperlegible, system-ui, sans-serif" font-weight="700" font-size="56" fill="{L["text"]}">LabFetch</text></svg>\n')
open(f'{ROOT}/logo/labfetch-lockup.svg', 'w').write(word)
LOGOS['labfetch-lockup.svg'] = ('Icon + wordmark for headers and the README', None)

# ---------- checks
CHECK_PAIRS = [('Body text', 'text', 'surface', 4.5), ('Body text on page', 'text', 'bg', 4.5), ('Secondary text', 'muted', 'surface', 4.5),
               ('Button text', 'on_primary', 'primary', 4.5), ('Link / primary on surface', 'primary', 'surface', 4.5),
               ('Focus ring vs page', 'primary', 'bg', 3), ('Input border', 'outline', 'surface', 3)] + \
    [(f'{k.title()} chip text', k+'_text', k+'_bg', 4.5) for k in DEF_STATUS] + [(f'{k.title()} icon', k, 'surface', 3) for k in DEF_STATUS]
CHECKS = []
for name, a, b, tgt in CHECK_PAIRS:
    vals = {m: contrast(t[a], t[b]) for m, t in MODES.items()}
    tg = {m: (7 if m.startswith('high') and tgt == 4.5 else tgt) for m in MODES}
    CHECKS.append((name, tgt, vals, tg))
CHECKS.append(('Found slot vs box', 3, {m: contrast(MK['found'], MK['tile']) for m in MODES}, {m: 3 for m in MODES}))
fails = [(n, m, round(v[m], 2)) for n, _, v, tg in CHECKS for m in MODES if v[m] < tg[m]]
cvd = {}
for m, t in MODES.items():
    w = 9
    for kind in ('normal', 'protan', 'deutan', 'tritan'):
        c = {k: sim(t[k], kind) for k in ('success', 'warning', 'danger')}
        for a, b in (('success', 'danger'), ('success', 'warning'), ('warning', 'danger')): w = min(w, dE(c[a], c[b]))
    cvd[m] = w
json.dump({'fails': fails, 'cvd': cvd}, open('/tmp/gen/ds_checks.json', 'w'))
print('fails:', fails); print('cvd:', {k: round(v, 3) for k, v in cvd.items()})
import pickle; pickle.dump(dict(L=L, D=D, HL=HL, HD=HD, MK=MK, CHECKS=CHECKS, cvd=cvd, TYPE=TYPE, SPACE=SPACE, RADIUS=RADIUS, SIZE=SIZE,
    MOTION=MOTION, ORDER=ORDER, DESC=DESC, LOGOS={k: v[0] for k, v in LOGOS.items()}, BOX=BOX, BRAND=BRAND, SHAD=SHAD), open('/tmp/gen/ds.pkl', 'wb'))
