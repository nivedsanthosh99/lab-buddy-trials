---
category: Data display
---
# ItemRow and ItemList

One sample or reagent in a list or search results: name, location path, short ID, optional status chip. Pass `onClick` to make the row a button (opens the item). Group rows in `ItemList`.

```tsx
<ItemList>
  <ItemRow name="pUC19-GFP" location={["−80 #2", "Box 4", "B4"]} sampleId="LF-70Q1"
    status={<StatusChip status="success">In stock</StatusChip>} onClick={() => {}} />
</ItemList>
```
