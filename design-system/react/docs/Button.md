---
category: Actions
---
# Button

48 px tall by default, sized for gloved hands. **One `primary` button per screen**; everything else is `secondary`. Label buttons with a verb in sentence case: "Take out", "Add box", "Print labels".

- `danger` is outlined, never solid red. Always follow it with a confirm step and offer Undo.
- `ghost` for low-emphasis text actions such as "Cancel" in a dialog footer.
- `compact` (40 px) only in dense desktop tables. Never on phone screens used at the freezer.

```tsx
<Button variant="primary">Take out</Button>
<Button>Move</Button>
<Button variant="danger">Dispose</Button>
```
