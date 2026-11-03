# Tools used for the design-system research

- `color.py`: OKLCH ↔ sRGB conversion, WCAG contrast ratio, contrast fitting, and colour-blindness simulation (Machado et al. 2009).
- `measure.py`: renders look-alike glyph pairs (0/O, 1/l/I, 8/B, 5/S, 2/Z, rn/m) at 14 px and 64 px and scores how different they are. It needs `pip install fonttools pillow numpy` and the font files listed in `/tmp/fonts/index.json` (downloaded from Google Fonts).
