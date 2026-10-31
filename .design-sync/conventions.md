# LabFetch UI — how to build with it

LabFetch is lab inventory software (freezers, boxes, tubes, reagents). The design system is **Nitrile Comfort**: warm off-white "paper" surfaces, charcoal text, a calm nitrile-purple primary, Atkinson Hyperlegible fonts, 48 px touch targets for gloved hands. Components live on `window.LabFetchUI`.

## 1. Always wrap in `LabFetchRoot`
`LabFetchRoot` sets the page background (`--lf-bg`), text colour, fonts and theme. Without it a screen renders on white with system fonts.

```jsx
const { LabFetchRoot, Card, Button, ItemList, ItemRow, StatusChip, BoxGrid } = window.LabFetchUI;
<LabFetchRoot theme="light" style={{ minHeight: '100vh', padding: 24 }}>…</LabFetchRoot>
```
- `theme`: `"auto"` (default, follows the device) | `"light"` | `"dark"`. `contrast="high"` gives the accessibility theme.

## 2. Styling idiom: CSS variables `--lf-*`
No utility classes. Use the components; for your own layout glue use inline styles or CSS with these tokens (all defined in `styles.css` → `_ds_bundle.css`):
- **Surfaces:** `--lf-bg` (page), `--lf-surface` (cards, inputs), `--lf-surface-raised` (menus, dialogs), `--lf-subtle` (hover/selected).
- **Text & lines:** `--lf-text`, `--lf-muted` (secondary), `--lf-divider` (decorative), `--lf-outline` (input/control borders).
- **Action:** `--lf-primary`, `--lf-on-primary`.
- **Status:** `--lf-success|warning|danger|info` (icons) with `-bg` and `-text` pairs for chips.
- **Box grid:** `--lf-box`, `--lf-box-slot`, `--lf-box-empty`, `--lf-found`.
- **Type:** `--lf-font-sans`, `--lf-font-mono`; sizes `--lf-text-caption|small|body|lead|h3|h2|h1|display`.
- **Space:** `--lf-space-1|2|3|4|5|6|8|10|12|16` (4 px grid). **Radius:** `--lf-radius-sm|md|lg|full`. **Size:** `--lf-size-target` (48 px), `--lf-size-target-compact`, `--lf-size-target-large`.
- **Shadow:** `--lf-shadow-sm|md|lg`.

Never hard-code hex colours; never use pure white or pure black backgrounds.

## 3. House rules (follow exactly)
- One `<Button variant="primary">` per screen; everything else `secondary`. Destructive = `variant="danger"` + confirm + Undo `Toast`.
- Status is always `<StatusChip status=…>` with a word ("In stock", "Low stock", "Expired"), never colour alone.
- IDs → `<SampleId>`; storage locations → `<LocationPath segments={[…]}>`; both use the mono font.
- The box view is `<BoxGrid>` with exactly one `found` slot per screen. Rows are letters, columns numbers (A1 top-left).
- Empty lists → `<EmptyState>` with one primary action. Printed labels → `<PrintLabel>` (always black on white).
- Header: `<Logo variant="lockup" />`. Sentence-case labels, short and specific copy ("Found in −80 #2 › Box 4 › B4").

## 4. Where to look
Read `styles.css` and its imports for every token, and each component's `.prompt.md` and `.d.ts` for props and examples. `guidelines/README.md` is the full design-system guide.

## 5. Example
```jsx
<LabFetchRoot theme="light" style={{ padding: 24, display: 'grid', gap: 'var(--lf-space-6)' }}>
  <Card title="Search results" subtitle="2 matches for “pUC19”">
    <ItemList>
      <ItemRow name="pUC19-GFP" location={['−80 #2', 'Box 4', 'B4']} sampleId="LF-70Q1"
        status={<StatusChip status="success">In stock</StatusChip>} onClick={() => {}} selected />
      <ItemRow name="pUC19-mCherry" location={['−80 #2', 'Box 4', 'B5']} sampleId="LF-8B5S"
        status={<StatusChip status="warning">Low stock</StatusChip>} onClick={() => {}} />
    </ItemList>
  </Card>
  <BoxGrid title="Box 4" caption="28 / 81" rows={9} cols={9} filled={['A1', 'A2', 'B5']} found="B4" showLegend />
  <Button variant="primary">Take out</Button>
</LabFetchRoot>
```
