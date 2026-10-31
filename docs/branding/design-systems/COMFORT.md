# Recommended colour scheme for long sessions: Nitrile Comfort

**Recommendation:** default to **light mode on a warm off-white background with soft dark-grey text**, using the Nitrile system's Atkinson Hyperlegible fonts and a calmer purple. **Follow the device's dark-mode setting**, and offer **High Contrast** as a user setting.

Ready-to-use tokens: [`tokens/21-nitrile-comfort.css`](tokens/21-nitrile-comfort.css) · Visual comparison: [comfort.html](comfort.html)

## Why

| Finding | Evidence | What it means for LabFetch |
| --- | --- | --- |
| Dark text on a light background is read more accurately, especially small text | Good: controlled studies (Buchner et al. 2009; Piepenbrock et al. 2013, 2014). Evidence on fatigue specifically is mixed | Light mode is the default |
| A screen much brighter than the room tires the eyes | Good: Benedetto et al. 2014; later studies found comfortable brightness rises with room light | Follow the system light/dark setting so the screen matches the room; dark mode for dim rooms and night shifts |
| Pure white can dazzle; dark-not-black on light-not-white is easier | Moderate: British Dyslexia Association guidance; 2017 study of background colours for readers with and without dyslexia | Warm paper backgrounds, charcoal text |
| Dark mode reduces eye strain | Weak in bright rooms. Light-on-dark text can look blurred (halation) for people with astigmatism | Dark mode is offered, not forced |
| Saturated colours, especially red next to blue, make the eyes refocus | Moderate: 2020 *Vision Research* study on blue-red pairs; long-standing HCI guidance | Neutrals carry the screen; colour only marks actions, status and the found slot |
| Blue light from screens causes eye strain | Not supported: American Academy of Ophthalmology | No "blue-light" features needed; recommend breaks (20-20-20 rule) |

## Measured changes (all 20 systems had the same issue)

Every one of the 20 systems uses near-pure-white cards (relative luminance 0.99) with near-black text at about 17:1. Nitrile Comfort keeps everything else from Nitrile and changes only that:

| | Nitrile | Nitrile Comfort |
| --- | --- | --- |
| Card colour (light) | `#FEFEFF` (luminance 0.99) | `#FBF7F0` (luminance 0.93, 6% less glare) |
| Body text (light) | `#1A1923`, 17.3:1 | `#2D2D35`, 12.8:1 (still above the 7:1 AAA level) |
| Secondary text (light) | 4.6:1 | 5.5:1 |
| Purple (light) | `#7B62D6`, chroma 0.17 | `#7263B8`, chroma 0.13 |
| Dark background | `#0F0E17` | `#17171C` (charcoal, not near-black) |
| Dark text | 14.7:1 | 11.6:1, warm off-white |
| Status colours, closest pair under colour blindness | ΔE 0.090 | ΔE 0.090 |

Input borders (3.05:1), status icons (≥3:1), chip text (≥5.5:1) and white button text (5.0:1) all pass WCAG 2.2 AA.

The same paper-background change can be applied to any of the other 19 systems. Golden Retriever and Chocolate Lab already lean warm, so they'd suit it well.

## Settings to ship
1. **Theme: Auto (default) / Light / Dark.** Auto follows the device.
2. **High contrast** (system #19): 7:1 everywhere, 18 px text, 56 px targets.
3. **Text size**: 100% / 115% / 130%.
4. Optional reminder for screen breaks is out of scope; the 20-20-20 rule belongs in the help page.

## Sources
- Piepenbrock, Mayr & Buchner, *Smaller pupil size and better proofreading performance with positive than with negative polarity displays*, Ergonomics (2014): https://documentacion.fundacionmapfre.org/documentacion/publico/en/bib/150136.do
- Summary of polarity research: https://cogsci.nl/blog/is-bright-text-on-a-dark-background-a-good-idea
- Display polarity and visual fatigue: https://ebpj.e-iph.co.uk/index.php/EBProceedings/article/view/4611 , https://www.preprints.org/manuscript/202404.1073
- Benedetto et al. (2014), screen luminance and fatigue: https://lead.ube.fr/wp-content/uploads/2023/09/Benedetto_et_al._2014.pdf
- Screen luminance vs ambient light: https://doaj.org/article/bf903f5a690b493cb988ef10dff8c0a5
- Dyslexia style guidance: https://dyslexiascotland.org.uk/contrasting-advice-what-colours-are-best-for-accessibility/ , https://www.changedyslexia.org/publications/pdfs/2017-ASSETS-Good%20Background%20Colors.pdf
- Dark mode and astigmatism (journalism): https://broadly.vice.com/en/article/ywyqxw/apple-dark-mode-eye-strain-battery-life
- Colour and refocusing: https://web.mit.edu/6.813/www/sp16/classes/16-color/ , https://colorimaginglab.ugr.es/pages/pdfs/visionresearch_2020/!
- AAO on blue light and 20-20-20: https://www.healthday.com/health-news/eye-care/screens-are-everywhere-resolve-to-protect-your-vision
