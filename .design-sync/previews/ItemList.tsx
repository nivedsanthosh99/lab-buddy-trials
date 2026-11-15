import { ItemList, ItemRow, StatusChip } from '@labfetch/ui';

export const LowStockList = () => (
  <div style={{ width: 480 }}>
    <ItemList>
      <ItemRow name="Tris-HCl 1 M, pH 8.0" location={['Bench shelf', 'Buffers']} meta="Reagent · 2 bottles left" status={<StatusChip status="warning">Low stock</StatusChip>} />
      <ItemRow name="Pipette tips, 200 µL" location={['Store room', 'Shelf 3']} meta="Consumable · 1 box left" status={<StatusChip status="warning">Low stock</StatusChip>} />
      <ItemRow name="Ampicillin 100 mg/mL" location={['−20 #1', 'Box 2', 'A3']} meta="Antibiotic · Expired 2026-10-12" status={<StatusChip status="danger">Expired</StatusChip>} />
    </ItemList>
  </div>
);
