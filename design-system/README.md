# LabFetch Design System — Nitrile Comfort

The design system for LabFetch. It is tuned for long sessions at the bench: light by default on warm off-white, soft charcoal text, Atkinson Hyperlegible fonts, a calm nitrile purple, 48 px touch targets for gloved hands, dark mode that follows the device, and a high-contrast theme.

Research behind it: [branding](../docs/branding/README.md) · [logo marks](../docs/branding/lab-grid/README.md) · [20 design systems compared](../docs/branding/design-systems/README.md) · [why this scheme](../docs/branding/design-systems/COMFORT.md). Live specimen: [preview.html](preview.html).

## Files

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

The variable font registers itself as "Atkinson Hyperlegible Next Variable"; `--lf-font-sans` lists that name first, then the plain name for the preview page.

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

| Token | Role | Light | Dark | High contrast (light / dark) |
| --- | --- | --- | --- | --- |
| `--lf-bg` | Page background | `#F4F0E7` | `#17171C` | `#F7F7F7` / `#0E1011` |
| `--lf-surface` | Cards, lists, inputs | `#FBF7F0` | `#202026` | `#FEFEFE` / `#171A1C` |
| `--lf-surface-raised` | Menus, popovers, dialogs | `#FEFCF8` | `#292930` | `#FEFEFE` / `#252728` |
| `--lf-subtle` | Hover and selected rows | `#EDE9E1` | `#2B2B31` | `#E4E4E4` / `#292929` |
| `--lf-text` | Body text | `#2D2D35` | `#DEDAD3` | `#121212` / `#EBEBEB` |
| `--lf-muted` | Secondary text, captions | `#63646B` | `#999791` | `#575757` / `#A6A6A6` |
| `--lf-divider` | Decorative lines (not for inputs) | `#E0DCD4` | `#35353B` | `#DEDEDE` / `#2E2E2E` |
| `--lf-outline` | Input and button borders (3:1) | `#928E88` | `#6A6B71` | `#929292` / `#676767` |
| `--lf-primary` | Main actions, links, focus ring | `#7263B8` | `#9F95DA` | `#0557AA` / `#72AEFA` |
| `--lf-on-primary` | Text on primary | `#FFFFFF` | `#17171C` | `#FFFFFF` / `#0E1011` |
| `--lf-success` | Success icon and indicator | `#0B7F66` | `#5FB49A` | `#14836A` / `#35B191` |
| `--lf-success-bg` | Success chip background | `#D5F1E7` | `#1A372E` | `#D7F9ED` / `#0E3329` |
| `--lf-success-text` | Success chip text | `#096954` | `#77B6A1` | `#0E5B49` / `#75CAB0` |
| `--lf-warning` | Warning icon and indicator | `#C47E0F` | `#EEB775` | `#C98218` / `#FEB65B` |
| `--lf-warning-bg` | Warning chip background | `#FAE6CF` | `#3F2C15` | `#FFEDD9` / `#3C260A` |
| `--lf-warning-text` | Warning chip text | `#815106` | `#CAA06E` | `#6F470A` / `#E4AD6B` |
| `--lf-danger` | Danger icon and indicator | `#B71824` | `#CA635D` | `#BB1F28` / `#D64E4B` |
| `--lf-danger-bg` | Danger chip background | `#FEE2DF` | `#492421` | `#FEEBE9` / `#471C1A` |
| `--lf-danger-text` | Danger chip text | `#A53231` | `#E48F88` | `#9E131D` / `#FF9A92` |
| `--lf-info` | Info icon and indicator | `#216DB2` | `#71A2D4` | `#2671B6` / `#5B9CDC` |
| `--lf-info-bg` | Info chip background | `#DBECFD` | `#213243` | `#E6F2FF` / `#192D41` |
| `--lf-info-text` | Info chip text | `#285F95` | `#85ACD3` | `#0A528D` / `#8BBDF0` |

Box grid and brand colours are the same in every theme:

| Token | Role | Value |
| --- | --- | --- |
| `--lf-box` | Box background (and logo tile) | `#1B1530` |
| `--lf-box-slot` | Filled slot | `#4A426A` |
| `--lf-box-empty` | Empty slot | `#302A4A` |
| `--lf-found` | Found / selected slot | `#B79CFF` |
| `--lf-brand-coat` | Labrador coat (logo only) | `#E8B84A` |
| `--lf-brand-ear` | Labrador ear (logo only) | `#B9852A` |
| `--lf-brand-nose` | Labrador nose (logo only) | `#2B2118` |

**Colour rules**
- One primary action per screen uses `primary`. Everything else is a secondary (outlined) button.
- Destructive actions use an outlined button with a danger icon and a confirm step, not a solid red button.
- `divider` is for decoration only. Inputs and controls use `outline`, which meets 3:1.
- Never put saturated red text on blue, or blue on red.

### Accessibility checks
Every pair below was computed with the WCAG 2.2 formula. Target is 4.5:1 for text (7:1 in high contrast) and 3:1 for borders, icons and the focus ring.

| Pair | Light | Dark | HC light | HC dark |
| --- | ---: | ---: | ---: | ---: |
| Body text | 12.8 | 11.6 | 18.6 | 14.7 |
| Body text on page | 12.0 | 12.8 | 17.5 | 16.0 |
| Secondary text | 5.5 | 5.5 | 7.2 | 7.2 |
| Button text | 5.0 | 6.6 | 7.1 | 8.3 |
| Link / primary on surface | 4.7 | 6.0 | 7.1 | 7.6 |
| Focus ring vs page | 4.4 | 6.6 | 6.6 | 8.3 |
| Input border | 3.1 | 3.1 | 3.1 | 3.1 |
| Success chip text | 5.6 | 5.5 | 7.1 | 7.1 |
| Warning chip text | 5.6 | 5.5 | 7.1 | 7.1 |
| Danger chip text | 5.5 | 5.5 | 7.1 | 7.1 |
| Info chip text | 5.5 | 5.5 | 7.1 | 7.1 |
| Success icon | 4.6 | 6.5 | 4.6 | 6.5 |
| Warning icon | 3.1 | 9.0 | 3.1 | 10.0 |
| Danger icon | 6.2 | 4.2 | 6.2 | 4.2 |
| Info icon | 5.0 | 6.0 | 5.1 | 6.0 |
| Found slot vs box | 7.7 | 7.7 | 7.7 | 7.7 |

Status colours under simulated colour blindness (Machado 2009), closest pair ΔE: light 0.090, dark 0.084, high contrast 0.090 / 0.099. Warning, success and danger differ in lightness as well as hue.

## Typography

| Role | Font |
| --- | --- |
| Interface text | **Atkinson Hyperlegible Next** |
| Sample IDs, locations, quantities, barcodes text | **Atkinson Hyperlegible Mono** |

Both had the best look-alike-character scores of 47 fonts tested (0/O, 1/l/I, 8/B, 5/S, 2/Z at 14 px).

| Token | Size | Line height | Weight | Use |
| --- | ---: | ---: | ---: | --- |
| `--lf-text-caption` | 12px | 1.45 | 400 | Timestamps, helper text |
| `--lf-text-small` | 14px | 1.5 | 400 | Table cells, chips, secondary info |
| `--lf-text-body` | 16px | 1.55 | 400 | Default text |
| `--lf-text-lead` | 18px | 1.55 | 400 | Intro text, high-contrast body |
| `--lf-text-h3` | 20px | 1.35 | 700 | Card and section titles |
| `--lf-text-h2` | 24px | 1.3 | 700 | Page sections |
| `--lf-text-h1` | 30px | 1.2 | 700 | Page titles |
| `--lf-text-display` | 36px | 1.15 | 700 | Empty-state and onboarding headlines |

**Type rules**
- Never go below 12 px. Body text is 16 px (18 px in high contrast).
- Numbers in tables use tabular figures (`tabular-nums`, set by default on `table`).
- Mono text always has `slashed-zero` on (set by default on `code` and `.lf-mono`).
- Keep lines under about 75 characters in long text.
- Use sentence case for buttons and headings: "Take out", not "TAKE OUT".

## Space, size and shape

| Token | Value |
| --- | --- |
| `--lf-space-1` | 4px |
| `--lf-space-2` | 8px |
| `--lf-space-3` | 12px |
| `--lf-space-4` | 16px |
| `--lf-space-5` | 20px |
| `--lf-space-6` | 24px |
| `--lf-space-8` | 32px |
| `--lf-space-10` | 40px |
| `--lf-space-12` | 48px |
| `--lf-space-16` | 64px |
| `--lf-radius-sm` | 6px |
| `--lf-radius-md` | 12px |
| `--lf-radius-lg` | 16px |
| `--lf-radius-full` | 9999px |
| `--lf-size-target` | 48px |
| `--lf-size-target-compact` | 40px |
| `--lf-size-target-large` | 56px |
| `--lf-size-input-height` | 48px |
| `--lf-size-icon` | 20px |

- 4 px grid. Default gap inside cards is 16 px; between cards 24 px.
- **Touch targets are 48 px minimum** (56 px in high contrast), with at least 8 px between targets. Use `target-compact` (40 px) only in dense desktop tables, never on the freezer-side phone screens.
- Radius: 12 px for cards, inputs and buttons; 6 px for chips inside cards and box slots; full for pills.
- Elevation: light mode uses soft shadows; dark mode uses lighter surfaces (`surface-raised`) because shadows don't show on dark backgrounds.

## Motion
- Durations: 120ms (hover, press), 200ms (menus, toasts), 320ms (dialogs, the found-slot pulse). Easing `cubic-bezier(0.2, 0, 0, 1)`.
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

| File | Use |
| --- | --- |
| [`logo/labfetch-icon.svg`](logo/labfetch-icon.svg) | App icon and favicon (full colour) |
| [`logo/labfetch-icon-mono-black.svg`](logo/labfetch-icon-mono-black.svg) | One colour, for black-only label printers |
| [`logo/labfetch-icon-mono-white.svg`](logo/labfetch-icon-mono-white.svg) | One colour, reversed, for dark photos or dark backgrounds |
| [`logo/labfetch-empty-state.svg`](logo/labfetch-empty-state.svg) | Pop-up Box illustration for empty states and onboarding |
| [`logo/labfetch-lockup.svg`](logo/labfetch-lockup.svg) | Icon + wordmark for headers and the README |

- **Lab in the Slot** is the app icon, favicon and header mark. **Pop-up Box** is only for empty states and onboarding.
- Keep clear space of at least a quarter of the icon's width on every side. Minimum size 16 px.
- Don't recolour the dog, rotate the mark, add effects, or put the full-colour icon on a busy photo (use the one-colour versions).
- Forks may use the code but not the name or logo (add a trademark note to the README).

## Voice
- Short, plain and specific: "Found in Freezer 2 › Box 4 › B3", not "Your search returned 1 result".
- A little warmth in empty states and success messages ("Good find!"), none in errors.
- Errors say what happened and what to do: "That slot is taken by pUC19-GFP. Pick another slot or move it."
