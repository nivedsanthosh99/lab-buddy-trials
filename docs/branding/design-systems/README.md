# LabFetch — 20 design systems

Twenty complete design systems built around the **Lab in the Slot** and **Pop-up Box** marks ([lab-grid](../lab-grid/README.md) #1 and #13). Each one defines light and dark colour tokens, a sans and a mono font, corner radius, touch-target size and body size. Open **[gallery.html](gallery.html)** to see live light/dark UI previews built from each system's tokens. Ready-to-use CSS token files are in [`tokens/`](tokens/).

**For long sessions and accessibility, see [COMFORT.md](COMFORT.md)**: the recommended Nitrile Comfort scheme ([comparison](comfort.html)).

## 1. Research

### Contrast (functionality, readability)
- WCAG 2.2 AA: **4.5:1** for normal text, **3:1** for large text and for non-text UI such as input borders, icons and focus rings (SC 1.4.3, 1.4.11). AAA raises text to **7:1**.
- APCA (a newer contrast model) is not part of WCAG yet. It's useful as a second opinion, but conformance is still measured with the WCAG ratios.
- Every colour in these systems was **generated, then adjusted until it passed**, including secondary text, input borders and status-chip text, which hand-picked palettes often fail.

### Colour blindness (functionality)
- Roughly 1 in 12 men and 1 in 200 women have a colour-vision deficiency. The Okabe-Ito palette was designed for this case.
- **Finding:** when warning, success and danger are all tuned to the same contrast, they end up equally light and nearly merge under deuteranopia (closest-pair ΔE 0.044; even the Okabe-Ito orange and vermillion collided). Separating them by **lightness** (warning lightest, danger darkest in light mode, reversed in dark mode) and moving success toward **teal** doubled the separation (ΔE ≈ 0.09).
- A magenta-shifted danger red (tried in Kennel Brick to avoid clashing with the brand) cut separation to 0.034, so it was dropped.
- Colour is never the only cue (WCAG 1.4.1): status chips always show an icon and a word.

### Fonts (readability)
- Sample IDs such as `LF-70Q1` mix letters and digits, so telling look-alikes apart is a functional requirement. I downloaded **26 sans and 21 mono** fonts from Google Fonts, rendered look-alike pairs at **14 px**, and measured how different each pair looks pixel by pixel (0 = identical).
- **Best sans:** Atkinson Hyperlegible (worst pair 0.50), Work Sans (0.44), Atkinson Hyperlegible Next (0.41), Schibsted Grotesk (0.39), Instrument Sans (0.37), Mulish (0.37).
  **Weak:** DM Sans, Manrope and Libre Franklin draw l and I identically (0.00); Rubik's 0 and O are nearly identical (0.02).
- **Best mono:** Atkinson Hyperlegible Mono (0.49), Fira Code (0.46), Source Code Pro (0.41), Inconsolata (0.38), Fragment Mono (0.35).
  **Weak 0/O:** JetBrains Mono (0.06), Space Mono (0.08), IBM Plex Mono (0.11).
- **Finding:** Google Fonts serves trimmed fonts without the optional slashed or dotted zero, even to browsers. The full releases of JetBrains Mono and IBM Plex Mono have a distinct zero, but the Google copies don't. Either choose a mono whose default zero is already distinct, or **bundle the full font files** with the app. Since LabFetch is self-hosted, bundling also removes a third-party request.
- x-height (how tall lowercase letters are) matters for small text. All chosen sans fonts are between 0.49 and 0.55 em.
- Use **tabular figures** (`font-variant-numeric: tabular-nums`) in tables so columns of numbers line up.

### Dark mode (readability, appeal)
- Avoid pure black: use dark grey surfaces (Material uses #121212), off-white text and desaturated accents. Show elevation by making raised surfaces lighter, because shadows don't show on dark backgrounds.

### Touch targets (functionality)
- WCAG 2.2: 24 px minimum (AA) and 44 px (AAA). Apple recommends 44 pt and Android 48 dp. Gloves make fingers less precise, so **48 px is the default** and **56 px** in the accessibility theme.

### Token structure
- Two layers: raw colours, then **semantic roles** named by what they do (`text`, `muted`, `primary`, `success-bg`…), each mapped to a light and a dark value. These systems use about 24 roles, within the commonly suggested 15–30.

## 2. Rules for every system
1. **Mono font for IDs, locations, quantities and barcodes text.** Sans for everything else.
2. **Status = icon + word + colour.** Never colour alone.
3. **The box grid always uses the mark's box colour**, so the logo and the app's main screen look the same. The found slot is the only highlight.
4. **Labels print black-only.** Thermal printers can't print colour; the label design never relies on it.
5. **48 px touch targets minimum**, 8 px between targets.
6. **No pure black in dark mode**, and off-white text.
7. Bundle fonts locally and turn on slashed-zero where the font supports it.

## 3. Ranking
Readability and function are calculated from the measurements. Appeal is my judgement and should be tested with lab members.

| # | System | Sans + Mono | Read | Func | Appeal | Avg |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 5 | Golden Retriever | Nunito Sans + Fira Code | 3.0 | 4.5 | 5 | **4.17** |
| 2 | Nitrile | Atkinson Hyperlegible Next + Atkinson Hyperlegible Mono | 3.7 | 4.5 | 4 | **4.07** |
| 19 | High Contrast AAA | Atkinson Hyperlegible Next + Fira Code | 4.6 | 4.6 | 3 | **4.07** |
| 13 | Chocolate Lab | Schibsted Grotesk + Fragment Mono | 3.5 | 4.5 | 4 | **4.00** |
| 20 | Soft Pastel | Work Sans + Inconsolata | 3.5 | 4.5 | 4 | **4.00** |
| 1 | Freezer Slate | IBM Plex Sans + Source Code Pro | 3.4 | 4.5 | 4 | **3.97** |
| 7 | Cryo Ice | Instrument Sans + Fragment Mono | 3.3 | 4.5 | 4 | **3.93** |
| 4 | Night Shift | Ubuntu Sans + Ubuntu Sans Mono | 2.9 | 4.5 | 4 | **3.80** |
| 6 | Okabe-Ito Safe | Fira Sans + Fira Code | 3.7 | 4.5 | 3 | **3.73** |
| 8 | Lab Coat | Inter + Fira Mono | 2.9 | 4.3 | 4 | **3.73** |
| 14 | Black Lab | IBM Plex Sans + IBM Plex Mono | 2.6 | 3.5 | 5 | **3.70** |
| 15 | Agar Plate | Rubik + Source Code Pro | 2.6 | 4.5 | 4 | **3.70** |
| 17 | Plate Navy | Public Sans + Fira Mono | 2.6 | 4.3 | 4 | **3.63** |
| 9 | Bench Sage | Lexend + Red Hat Mono | 2.8 | 4.0 | 4 | **3.60** |
| 10 | Sharpie | Work Sans + Overpass Mono | 3.1 | 4.5 | 3 | **3.53** |
| 11 | Kennel Brick | Figtree + DM Mono | 2.5 | 4.0 | 4 | **3.50** |
| 12 | Tennis Court | Mulish + Chivo Mono | 2.9 | 4.5 | 3 | **3.47** |
| 18 | Thermal Print | Atkinson Hyperlegible + Atkinson Hyperlegible Mono | 3.7 | 4.5 | 2 | **3.40** |
| 16 | Instrument | Geist + Geist Mono | 2.4 | 3.6 | 4 | **3.33** |
| 3 | Clinical | Noto Sans + Noto Sans Mono | 3.1 | 3.7 | 3 | **3.27** |

How the scores are calculated:
- **Readability** = 60% font look-alike score (sans and mono, at 14 px) + 25% secondary-text contrast margin + 15% x-height.
- **Function** = 35% status separation under colour blindness + 35% mono 0/O distinctness + 30% touch-target size.
- **Appeal** = my judgement (1–5).

## 4. Recommendation
1. **Nitrile (#2) as the default system.** It has the best measured readability among the main themes and strong function scores, and it carries the nitrile-purple, gloves-on story.
2. **Golden Retriever (#5) if the dog should lead.** It tops the average only because of my appeal score; it's the warmest and most on-brand. Switching its sans to Atkinson Hyperlegible Next removes its readability weakness.
3. **High Contrast AAA (#19) as a user setting** next to the default.

## 5. The 20 systems

### 1. Freezer Slate

The baseline: Found Slot's slate box and amber highlight, with calm cool greys and a slate-blue action colour.

- **Fonts:** IBM Plex Sans + Source Code Pro — IBM Plex Sans is proven in technical tools. Source Code Pro is the mono instead of IBM Plex Mono because Google's copy of Plex Mono has a plain zero (0 and O look alike).
- **Measured:** sans worst pair l/I (0.32), mono worst pair 5/S (0.41), mono 0/O 0.49
- **Shape:** radius 8 px, touch target 48 px, body 16 px
- **Mark:** box `#0F1B2D`, filled slot `#374A66`, found `#FFB020`
- **Scores:** readability 3.4, function 4.5, appeal 4 → **3.97**
- **Tokens:** [`tokens/01-freezer-slate.css`](tokens/01-freezer-slate.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F3F7FC` | `#091017` |
| Surface | `#FDFEFF` | `#121A23` |
| Text | `#141B23` | `#E8ECF0` |
| Secondary text | `#6C7580` | `#7C848B` |
| Input border | `#8A949D` | `#60676E` |
| Primary | `#4076BA` | `#7EAEEA` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.2 / 14.8; Secondary text 4.6 / 4.6; Button text 4.6 / 8.3; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 9.5. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 2. Nitrile

Nitrile-glove purple as the action colour, with a light violet found slot. Built around Atkinson Hyperlegible for people working with gloves on in bad light.

- **Fonts:** Atkinson Hyperlegible Next + Atkinson Hyperlegible Mono — The Atkinson family scored highest on look-alike characters in both sans and mono, and both share the same letter shapes.
- **Measured:** sans worst pair 1/I (0.41), mono worst pair 2/Z (0.49), mono 0/O 0.51
- **Shape:** radius 12 px, touch target 48 px, body 16 px
- **Mark:** box `#1B1530`, filled slot `#4A426A`, found `#B79CFF`
- **Scores:** readability 3.7, function 4.5, appeal 4 → **4.07**
- **Tokens:** [`tokens/02-nitrile.css`](tokens/02-nitrile.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F6F6FB` | `#0F0E17` |
| Surface | `#FEFEFF` | `#191822` |
| Text | `#1A1923` | `#EBEAF0` |
| Secondary text | `#757380` | `#82828B` |
| Input border | `#93919E` | `#66656E` |
| Primary | `#7B62D6` | `#AA9BF9` |
| Success | `#14836A` | `#35B091` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D54E4B` |

Contrast: Body text 17.3 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 8.0; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 7.7. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 3. Clinical

High-key white and teal, like a clean-room or hospital system. Quiet and familiar to core facilities.

- **Fonts:** Noto Sans + Noto Sans Mono — Noto covers almost every script, which helps international labs. Its mono has a weak 0/O pair, so slash the zero or put IDs in another font.
- **Measured:** sans worst pair 1/I (0.31), mono worst pair 0/O (0.24), mono 0/O 0.24
- **Shape:** radius 6 px, touch target 44 px, body 16 px
- **Mark:** box `#0B2A33`, filled slot `#2B5764`, found `#FFB020`
- **Scores:** readability 3.1, function 3.7, appeal 3 → **3.27**
- **Tokens:** [`tokens/03-clinical.css`](tokens/03-clinical.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F3F8F8` | `#081112` |
| Surface | `#FCFFFF` | `#111C1C` |
| Text | `#141C1D` | `#E8ECEC` |
| Secondary text | `#6C7677` | `#7D8585` |
| Input border | `#8B9596` | `#606869` |
| Primary | `#148379` | `#5DBEB2` |
| Success | `#15846A` | `#35B191` |
| Warning | `#C98218` | `#FFB65C` |
| Danger | `#BC1F28` | `#D64F4B` |

Contrast: Body text 17.2 / 14.6; Secondary text 4.6 / 4.6; Button text 4.6 / 8.6; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 8.2. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.089.

### 4. Night Shift

Dark-first for freezer rooms and late nights: deep navy, amber actions, off-white text and no pure black.

- **Fonts:** Ubuntu Sans + Ubuntu Sans Mono — Ubuntu Sans Mono has a dotted zero by default and a high x-height, so it stays clear on phones in dim rooms.
- **Measured:** sans worst pair l/I (0.26), mono worst pair 1/I (0.28), mono 0/O 0.49
- **Shape:** radius 10 px, touch target 48 px, body 16 px
- **Mark:** box `#0A1220`, filled slot `#36445B`, found `#FFB020`
- **Scores:** readability 2.9, function 4.5, appeal 4 → **3.80**
- **Tokens:** [`tokens/04-night-shift.css`](tokens/04-night-shift.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F2F7FE` | `#07101B` |
| Surface | `#FDFEFF` | `#101A27` |
| Text | `#111B28` | `#E6ECF3` |
| Secondary text | `#687587` | `#798491` |
| Input border | `#8794A6` | `#5D6774` |
| Primary | `#A26813` | `#DE9B47` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.2 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 8.1; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 10.3. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 5. Golden Retriever

Warm and friendly, led by the dog: honey neutrals, ochre actions, a chocolate box and a bright butter found slot.

- **Fonts:** Nunito Sans + Fira Code — Nunito Sans's rounded shapes echo the dog. Fira Code gives a slashed zero and clear 1/l/I for IDs. Its programming ligatures should be turned off for IDs.
- **Measured:** sans worst pair l/I (0.21), mono worst pair l/I (0.46), mono 0/O 0.52
- **Shape:** radius 14 px, touch target 48 px, body 16 px
- **Mark:** box `#2B2118`, filled slot `#5D4B3B`, found `#FFD166`
- **Scores:** readability 3.0, function 4.5, appeal 5 → **4.17**
- **Tokens:** [`tokens/05-golden-retriever.css`](tokens/05-golden-retriever.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#FAF6F2` | `#140E07` |
| Surface | `#FFFEFC` | `#1F180F` |
| Text | `#201911` | `#EEEBE6` |
| Secondary text | `#7C7369` | `#888279` |
| Input border | `#999287` | `#6B655E` |
| Primary | `#AE620E` | `#DE9A60` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.2 / 14.8; Secondary text 4.6 / 4.6; Button text 4.6 / 8.1; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 10.9. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 6. Okabe-Ito Safe

Every status and accent colour comes from the Okabe-Ito palette, designed to stay distinct with colour blindness.

- **Fonts:** Fira Sans + Fira Code — Fira was designed for small screens. Both Fira fonts scored well on look-alike pairs.
- **Measured:** sans worst pair l/I (0.32), mono worst pair l/I (0.46), mono 0/O 0.52
- **Shape:** radius 8 px, touch target 48 px, body 16 px
- **Mark:** box `#0F1B2D`, filled slot `#374A66`, found `#E69F00`
- **Scores:** readability 3.7, function 4.5, appeal 3 → **3.73**
- **Tokens:** [`tokens/06-okabe-ito-safe.css`](tokens/06-okabe-ito-safe.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F4F7FB` | `#0A1016` |
| Surface | `#FDFEFF` | `#121A21` |
| Text | `#151B21` | `#E8ECEF` |
| Secondary text | `#6D757D` | `#7D8489` |
| Input border | `#8B949C` | `#60676C` |
| Primary | `#177ABA` | `#6AB2EB` |
| Success | `#138461` | `#42B087` |
| Warning | `#C18616` | `#F8B84D` |
| Danger | `#9E460B` | `#C75E1A` |

Contrast: Body text 17.2 / 14.8; Secondary text 4.6 / 4.6; Button text 4.6 / 8.4; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 7.7. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 7. Cryo Ice

Cold, crisp blues for cryo-heavy labs, with a frost-cyan found slot on an LN2-navy box.

- **Fonts:** Instrument Sans + Fragment Mono — Instrument Sans has very distinct 1/l/I. Fragment Mono pairs with it closely and keeps 0 and O apart.
- **Measured:** sans worst pair 8/B (0.37), mono worst pair 8/B (0.34), mono 0/O 0.45
- **Shape:** radius 8 px, touch target 48 px, body 16 px
- **Mark:** box `#0B1E3F`, filled slot `#304C7A`, found `#5CE1E6`
- **Scores:** readability 3.3, function 4.5, appeal 4 → **3.93**
- **Tokens:** [`tokens/07-cryo-ice.css`](tokens/07-cryo-ice.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#EFF9FD` | `#031219` |
| Surface | `#FDFEFF` | `#091C25` |
| Text | `#0A1D26` | `#E3EDF2` |
| Secondary text | `#617783` | `#74868E` |
| Input border | `#8196A2` | `#586971` |
| Primary | `#1C7DAA` | `#54B6EB` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64F4B` |

Contrast: Body text 17.1 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 8.4; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 10.5. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 8. Lab Coat

Neutral greys and ink-black buttons, so the only colour on screen is the coral found slot and the status chips.

- **Fonts:** Inter + Fira Mono — Inter is the familiar UI default, but its 1 and l are close at small sizes (the ID font avoids this). Fira Mono has a clear zero.
- **Measured:** sans worst pair 1/l (0.21), mono worst pair 8/B (0.27), mono 0/O 0.36
- **Shape:** radius 8 px, touch target 48 px, body 16 px
- **Mark:** box `#18181B`, filled slot `#464650`, found `#FF6B4A`
- **Scores:** readability 2.9, function 4.3, appeal 4 → **3.73**
- **Tokens:** [`tokens/08-lab-coat.css`](tokens/08-lab-coat.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F7F7F7` | `#110F0F` |
| Surface | `#FEFEFE` | `#1C1819` |
| Text | `#1B1B1B` | `#EBEBEB` |
| Secondary text | `#747474` | `#838383` |
| Input border | `#929292` | `#666666` |
| Primary | `#12161F` | `#E4E8F0` |
| Success | `#14836A` | `#34B091` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D54E4A` |

Contrast: Body text 17.1 / 14.8; Secondary text 4.6 / 4.6; Button text 18.1 / 15.6; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 6.3. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 9. Bench Sage

Soft sage greens and lab-bench calm, with an amber found slot on a deep green box.

- **Fonts:** Lexend + Red Hat Mono — Lexend was designed around reading-fluency research. Success moves to teal so it doesn't clash with the green actions. Red Hat Mono's 0/O is weak, so slash the zero for IDs.
- **Measured:** sans worst pair 1/I (0.25), mono worst pair 0/O (0.23), mono 0/O 0.23
- **Shape:** radius 10 px, touch target 48 px, body 16 px
- **Mark:** box `#16302B`, filled slot `#355D55`, found `#FFB020`
- **Scores:** readability 2.8, function 4.0, appeal 4 → **3.60**
- **Tokens:** [`tokens/09-bench-sage.css`](tokens/09-bench-sage.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F4F8F4` | `#0A120B` |
| Surface | `#FCFFFD` | `#131C14` |
| Text | `#151D16` | `#E8EDE9` |
| Secondary text | `#6D776E` | `#7D867E` |
| Input border | `#8B968C` | `#606962` |
| Primary | `#42815B` | `#84BA96` |
| Success | `#198273` | `#47AF9D` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64F4B` |

Contrast: Body text 17.1 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 8.6; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 7.7. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.102.

### 10. Sharpie

Black and white with tape-yellow highlights, like marker on lab tape. The highest-contrast look short of the AAA system.

- **Fonts:** Work Sans + Overpass Mono — Work Sans scored second-best among the sans fonts. Overpass Mono has a slashed zero.
- **Measured:** sans worst pair rn/m (0.44), mono worst pair 1/I (0.23), mono 0/O 0.50
- **Shape:** radius 4 px, touch target 48 px, body 16 px
- **Mark:** box `#111111`, filled slot `#45433D`, found `#F6D33C`
- **Scores:** readability 3.1, function 4.5, appeal 3 → **3.53**
- **Tokens:** [`tokens/10-sharpie.css`](tokens/10-sharpie.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F7F7F7` | `#110F0F` |
| Surface | `#FEFEFE` | `#1C1819` |
| Text | `#1B1B1B` | `#EBEBEB` |
| Secondary text | `#747474` | `#838383` |
| Input border | `#929292` | `#666666` |
| Primary | `#161616` | `#E8E8E8` |
| Success | `#14836A` | `#34B091` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D54E4A` |

Contrast: Body text 17.1 / 14.8; Secondary text 4.6 / 4.6; Button text 18.1 / 15.6; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 12.9. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 11. Kennel Brick

Warm brick-red actions on cosy greys, with a navy box.

- **Fonts:** Figtree + DM Mono — Brick sits close to danger red, so destructive actions use outlined buttons with an icon, never a solid red fill. (A magenta-shifted danger red was tested and failed the colour-blindness check.) Figtree is friendly and geometric. Its 1 and l are close, which the mono avoids for IDs. DM Mono is compact but has a weak 1/l.
- **Measured:** sans worst pair 1/l (0.21), mono worst pair 1/l (0.23), mono 0/O 0.27
- **Shape:** radius 12 px, touch target 48 px, body 16 px
- **Mark:** box `#28324A`, filled slot `#4D5C7E`, found `#FFB020`
- **Scores:** readability 2.5, function 4.0, appeal 4 → **3.50**
- **Tokens:** [`tokens/11-kennel-brick.css`](tokens/11-kennel-brick.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#FBF5F4` | `#160D0A` |
| Surface | `#FFFEFD` | `#211713` |
| Text | `#211815` | `#EFEAE8` |
| Secondary text | `#7E726E` | `#8A817D` |
| Input border | `#9C908D` | `#6D6562` |
| Primary | `#BE5445` | `#EC8D7E` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.3 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 7.9; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 7.0. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 12. Tennis Court

Court green and tennis-ball yellow: the fetch-ball idea carried into a full UI.

- **Fonts:** Mulish + Chivo Mono — Mulish has very distinct l/I. Chivo Mono is a sturdy grotesque mono with a clear zero.
- **Measured:** sans worst pair 1/l (0.37), mono worst pair 8/B (0.22), mono 0/O 0.43
- **Shape:** radius 10 px, touch target 48 px, body 16 px
- **Mark:** box `#1F3B2D`, filled slot `#3F6752`, found `#D7E84B`
- **Scores:** readability 2.9, function 4.5, appeal 3 → **3.47**
- **Tokens:** [`tokens/12-tennis-court.css`](tokens/12-tennis-court.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F4F8F4` | `#0B110B` |
| Surface | `#FDFFFD` | `#141C14` |
| Text | `#161D16` | `#E9ECE9` |
| Secondary text | `#6F776E` | `#7F857E` |
| Input border | `#8D958D` | `#626962` |
| Primary | `#438252` | `#84BA8F` |
| Success | `#0D846E` | `#4DAF97` |
| Warning | `#C98218` | `#FEB65C` |
| Danger | `#BC1F28` | `#D64F4B` |

Contrast: Body text 17.1 / 14.6; Secondary text 4.6 / 4.6; Button text 4.6 / 8.6; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 9.0. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.095.

### 13. Chocolate Lab

Rich chocolate browns with a gold found slot. Premium and warm, like a well-kept lab notebook.

- **Fonts:** Schibsted Grotesk + Fragment Mono — Schibsted Grotesk scored in the top four sans fonts. Its weakest pair is 8/B, which is rare in sample IDs.
- **Measured:** sans worst pair 8/B (0.39), mono worst pair 8/B (0.34), mono 0/O 0.45
- **Shape:** radius 8 px, touch target 48 px, body 16 px
- **Mark:** box `#2E1F17`, filled slot `#61493B`, found `#FFC857`
- **Scores:** readability 3.5, function 4.5, appeal 4 → **4.00**
- **Tokens:** [`tokens/13-chocolate-lab.css`](tokens/13-chocolate-lab.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#FCF5F1` | `#170D06` |
| Surface | `#FFFEFD` | `#22170F` |
| Text | `#231810` | `#F0EAE6` |
| Secondary text | `#817168` | `#8C8179` |
| Input border | `#9F9087` | `#6F645C` |
| Primary | `#9D694B` | `#CF9F85` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.2 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 8.2; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 10.3. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 14. Black Lab

The institute edition: near-black and white, a gold found slot and IBM Plex throughout. Serious and expensive-looking.

- **Fonts:** IBM Plex Sans + IBM Plex Mono — The full IBM Plex release includes a dotted zero, but Google's copy doesn't. Bundle the font files and turn on slashed-zero.
- **Measured:** sans worst pair l/I (0.32), mono worst pair 0/O (0.11), mono 0/O 0.11
- **Shape:** radius 4 px, touch target 48 px, body 16 px
- **Mark:** box `#111111`, filled slot `#45433D`, found `#E9C46A`
- **Scores:** readability 2.6, function 3.5, appeal 5 → **3.70**
- **Tokens:** [`tokens/14-black-lab.css`](tokens/14-black-lab.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F5F7F9` | `#0D1014` |
| Surface | `#FDFEFF` | `#161A1F` |
| Text | `#191B1E` | `#EAEBED` |
| Secondary text | `#727479` | `#818387` |
| Input border | `#909398` | `#64676A` |
| Primary | `#13161B` | `#E5E8EC` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.1 / 14.7; Secondary text 4.6 / 4.6; Button text 18.1 / 15.5; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 11.3. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 15. Agar Plate

Agar amber and colony plum: a playful bio-lab palette that still meets contrast.

- **Fonts:** Rubik + Source Code Pro — Rubik's rounded shapes are friendly, but its 0 and O are nearly identical, so all IDs and numbers belong in Source Code Pro (dotted zero).
- **Measured:** sans worst pair 0/O (0.02), mono worst pair 5/S (0.41), mono 0/O 0.49
- **Shape:** radius 14 px, touch target 48 px, body 16 px
- **Mark:** box `#2D2A32`, filled slot `#595362`, found `#F2C14E`
- **Scores:** readability 2.6, function 4.5, appeal 4 → **3.70**
- **Tokens:** [`tokens/15-agar-plate.css`](tokens/15-agar-plate.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#FAF6F0` | `#140E05` |
| Surface | `#FFFEFC` | `#1F180C` |
| Text | `#20190E` | `#EEEBE5` |
| Secondary text | `#7C7365` | `#888277` |
| Input border | `#9A9284` | `#6C655B` |
| Primary | `#A0608C` | `#D096BC` |
| Success | `#14836A` | `#34B091` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D54E4A` |

Contrast: Body text 17.3 / 14.8; Secondary text 4.6 / 4.6; Button text 4.6 / 8.0; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 8.4. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 16. Instrument

Signal-orange actions on black and grey panels, like lab hardware. Tight, technical and dependable.

- **Fonts:** Geist + Geist Mono — Geist looks sharp, but its l and I are identical and Geist Mono's 0 is plain. It scores low on readability: a clear trade of looks for function.
- **Measured:** sans worst pair l/I (0.12), mono worst pair l/I (0.19), mono 0/O 0.21
- **Shape:** radius 3 px, touch target 44 px, body 16 px
- **Mark:** box `#141414`, filled slot `#47443F`, found `#F25C05`
- **Scores:** readability 2.4, function 3.6, appeal 4 → **3.33**
- **Tokens:** [`tokens/16-instrument.css`](tokens/16-instrument.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F8F6F5` | `#120F0C` |
| Surface | `#FFFEFD` | `#1D1815` |
| Text | `#1D1A18` | `#ECEBE9` |
| Secondary text | `#777471` | `#85827F` |
| Input border | `#969290` | `#686663` |
| Primary | `#C0551A` | `#F88852` |
| Success | `#14836A` | `#34B091` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D54E4A` |

Contrast: Body text 17.2 / 14.8; Secondary text 4.6 / 4.6; Button text 4.6 / 7.9; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 5.5. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 17. Plate Navy

Navy and coral from the Paw Plate direction. Confident, academic, slightly nautical.

- **Fonts:** Public Sans + Fira Mono — Public Sans comes from the US government's web design system. Its 1 and I are close, so IDs go in Fira Mono.
- **Measured:** sans worst pair 1/I (0.14), mono worst pair 8/B (0.27), mono 0/O 0.36
- **Shape:** radius 8 px, touch target 48 px, body 16 px
- **Mark:** box `#1D3557`, filled slot `#3E5F8E`, found `#FF8A70`
- **Scores:** readability 2.6, function 4.3, appeal 4 → **3.63**
- **Tokens:** [`tokens/17-plate-navy.css`](tokens/17-plate-navy.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F2F7FE` | `#07101B` |
| Surface | `#FDFEFF` | `#101A27` |
| Text | `#111B28` | `#E6ECF3` |
| Secondary text | `#687587` | `#798491` |
| Input border | `#8794A6` | `#5D6774` |
| Primary | `#5275B0` | `#8CACE1` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.2 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 8.3; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 5.4. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 18. Thermal Print

Almost monochrome: the screen matches what a black-only label printer can print. Colour is kept for status chips.

- **Fonts:** Atkinson Hyperlegible + Atkinson Hyperlegible Mono — The original Atkinson Hyperlegible had the best look-alike score of any sans tested, so it suits text that will also be printed.
- **Measured:** sans worst pair l/I (0.50), mono worst pair 2/Z (0.49), mono 0/O 0.51
- **Shape:** radius 2 px, touch target 48 px, body 16 px
- **Mark:** box `#111111`, filled slot `#45433D`, found `#FFFFFF`
- **Scores:** readability 3.7, function 4.5, appeal 2 → **3.40**
- **Tokens:** [`tokens/18-thermal-print.css`](tokens/18-thermal-print.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F7F7F7` | `#110F0F` |
| Surface | `#FEFEFE` | `#1C1819` |
| Text | `#1B1B1B` | `#EBEBEB` |
| Secondary text | `#747474` | `#838383` |
| Input border | `#929292` | `#666666` |
| Primary | `#161616` | `#E8E8E8` |
| Success | `#14836A` | `#34B091` |
| Warning | `#C98218` | `#FEB55B` |
| Danger | `#BB1F28` | `#D54E4A` |

Contrast: Body text 17.1 / 14.8; Secondary text 4.6 / 4.6; Button text 18.1 / 15.6; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 18.9. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 19. High Contrast AAA

An accessibility theme: every text colour, including secondary text, reaches 7:1, with 18 px body text and 56 px touch targets.

- **Fonts:** Atkinson Hyperlegible Next + Fira Code — Built to WCAG AAA (7:1 for all text, 44 px+ targets). Offer it as a setting, not as the default look.
- **Measured:** sans worst pair 1/I (0.41), mono worst pair l/I (0.46), mono 0/O 0.52
- **Shape:** radius 8 px, touch target 56 px, body 18 px
- **Mark:** box `#000814`, filled slot `#294157`, found `#FFC300`
- **Scores:** readability 4.6, function 4.6, appeal 3 → **4.07**
- **Tokens:** [`tokens/19-high-contrast-aaa.css`](tokens/19-high-contrast-aaa.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F7F7F7` | `#0E1011` |
| Surface | `#FEFEFE` | `#171A1C` |
| Text | `#121212` | `#EBEBEB` |
| Secondary text | `#575757` | `#A6A6A6` |
| Input border | `#929292` | `#676767` |
| Primary | `#0557AA` | `#72AEFA` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 18.6 / 14.7; Secondary text 7.2 / 7.2; Button text 7.1 / 8.3; Input border 3.1 / 3.1; Status chip text 7.1 / 7.1; Status icons 3.1 / 4.2; found vs box 12.5. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

### 20. Soft Pastel

Gentle periwinkle and peach, approachable for teaching labs, with every pair still tuned to pass AA.

- **Fonts:** Work Sans + Inconsolata — Work Sans plus Inconsolata (slashed zero) is a light, friendly pair with good look-alike scores.
- **Measured:** sans worst pair rn/m (0.44), mono worst pair 5/S (0.38), mono 0/O 0.48
- **Shape:** radius 16 px, touch target 48 px, body 16 px
- **Mark:** box `#2A2D4A`, filled slot `#515680`, found `#FFB4A2`
- **Scores:** readability 3.5, function 4.5, appeal 4 → **4.00**
- **Tokens:** [`tokens/20-soft-pastel.css`](tokens/20-soft-pastel.css)

| Role | Light | Dark |
| --- | --- | --- |
| Background | `#F7F6FA` | `#100E15` |
| Surface | `#FEFEFF` | `#1B1821` |
| Text | `#1C1921` | `#ECEAEF` |
| Secondary text | `#76737E` | `#848289` |
| Input border | `#95919C` | `#67656D` |
| Primary | `#636FBD` | `#98A6EB` |
| Success | `#14836A` | `#35B191` |
| Warning | `#C98218` | `#FEB65B` |
| Danger | `#BB1F28` | `#D64E4B` |

Contrast: Body text 17.2 / 14.7; Secondary text 4.6 / 4.6; Button text 4.6 / 8.2; Input border 3.1 / 3.1; Status chip text 4.6 / 4.6; Status icons 3.1 / 4.2; found vs box 7.8. Closest status pair under colour blindness: success/danger (deutan), ΔE 0.090.

## Sources
- WCAG 2.2 contrast and target size: https://developer.mozilla.org/en-US/docs/Web/Accessibility/Understanding_WCAG/Perceivable/Color_contrast , https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- WCAG 2.x vs APCA: https://uiux-atlas.pages.dev/lessons/color/contrast-and-accessibility-wcag-2x-and-apca
- Okabe-Ito palette: https://search.r-project.org/CRAN/refmans/thematic/html/okabe_ito.html , designing for colour blindness: https://color-blind-test.pages.dev/learn/design-for-color-blindness
- Colour-blindness simulation matrices: Machado, Oliveira & Fernandes (2009), *A Physiologically-based Model for Simulation of Color Vision Deficiency*, IEEE TVCG
- Atkinson Hyperlegible: https://github.com/googlefonts/atkinson-hyperlegible , https://www.allaboutvision.com/conditions/blindness-low-vision/atkinson-hyperlegible-typeface/
- Monospace legibility overview: https://madegooddesigns.com/best-monospace-fonts/
- x-height and UI fonts: https://uxdesign.cc/strategic-ui-font-selection-ratio-efficiency-shape-language-support-8c510d707905 , tabular figures: https://vaadin.com/docs/v25/designing-apps/typography
- Dark mode: https://atmos.style/blog/dark-mode-ui-best-practices , https://uxcel.com/blog/12-principles-of-dark-mode-design-627
- Semantic tokens: https://atmos.style/glossary/color-tokens , https://designproject.io/resources/guides/create-semantic-color-tokens/
- Font measurements: my own, from the Google Fonts files (October 2026)
