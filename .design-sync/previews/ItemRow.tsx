import { ItemRow, ItemList, StatusChip } from '@labfetch/ui';

export const SearchResults = () => (
  <div style={{ width: 480 }}>
    <ItemList>
      <ItemRow name="pUC19-GFP" location={['−80 #2', 'Box 4', 'B4']} sampleId="LF-70Q1" status={<StatusChip status="success">In stock</StatusChip>} onClick={() => {}} selected />
      <ItemRow name="pUC19-mCherry" location={['−80 #2', 'Box 4', 'B5']} sampleId="LF-8B5S" status={<StatusChip status="warning">Low stock</StatusChip>} onClick={() => {}} />
      <ItemRow name="pUC19 empty vector" location={['−20 #1', 'Box 12', 'A1']} sampleId="LF-2Z9K" status={<StatusChip status="danger">Used up</StatusChip>} onClick={() => {}} />
    </ItemList>
  </div>
);
export const WithMeta = () => (
  <div style={{ width: 480 }}>
    <ItemRow name="Anti-GAPDH (rabbit)" location={['Fridge 1', 'Shelf 2', 'C7']} meta="Antibody · 1:5000 · Lot 4471 · NK" sampleId="LF-G4PD" status={<StatusChip status="info">Shared</StatusChip>} />
  </div>
);
export const Minimal = () => (
  <div style={{ width: 480 }}><ItemRow name="HEK293T p12" location={['LN2 tank', 'Rack 3', 'Box 1', 'D2']} /></div>
);
