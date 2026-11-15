---
category: Forms
---
# TextField

A labelled input, 48 px tall. Always give it a visible `label`; placeholder text is only an example, never the label. Use `variant="search"` for the global search ("Search samples"), and `mono` for IDs, lot numbers and concentrations.

```tsx
<TextField variant="search" label="Search samples" placeholder="Name, ID or note" />
<TextField label="Concentration" mono placeholder="50 ng/µL" hint="Optional" />
<TextField label="Slot" defaultValue="B4" error="B4 is taken by pUC19-GFP. Pick another slot." />
```
