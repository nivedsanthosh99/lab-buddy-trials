---
category: Printing
---
# PrintLabel

What gets printed on a cryo tube or box. **Always black on white**: label printers can't print colour. Shows the short ID large in mono, the name, one line of details and a QR code. Pass a real QR element via `qr` in production; without it a placeholder pattern is drawn.

```tsx
<PrintLabel sampleId="LF-70Q1" name="pUC19-GFP" details="50 ng/µL · NK · 2026-10-31" />
```
