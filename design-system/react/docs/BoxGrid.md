---
category: Storage
---
# BoxGrid

A freezer box seen from above, LabFetch's main screen. Rows are letters, columns are numbers (A1 top-left). It uses the logo's box colours in every theme, so the app looks like the logo.

- `found` highlights the slot the user searched for. **Only one highlight per screen.**
- Common sizes: 9×9 cryo box (`rows={9} cols={9}`), 10×10, and 8×12 for 96-well layouts (`slotSize={22}`).
- Pass `onSlotClick` when slots can be chosen (adding or moving a sample).

```tsx
<BoxGrid title="Box 4" caption="56 / 81" rows={9} cols={9} filled={["A1","A2","B1"]} found="B4" showLegend />
```
