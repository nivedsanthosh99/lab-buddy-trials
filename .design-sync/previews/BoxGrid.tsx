import { BoxGrid } from '@labfetch/ui';

const filled9 = ['A1','A2','A3','A4','A5','A6','A7','A8','A9','B1','B2','B3','B5','B6','B7','C1','C2','C3','C4','C5','D1','D2','D3','E1','E2','F1','F4','G2'];
const filled96: string[] = [];
for (const r of 'ABCD') for (let c = 1; c <= 12; c++) filled96.push(`${r}${c}`);

export const SearchResult = () => (
  <BoxGrid title="Box 4" caption="28 / 81" rows={9} cols={9} filled={filled9} found="B4" showLegend />
);
export const PickASlot = () => (
  <BoxGrid title="Choose a slot" rows={5} cols={5} filled={['A1','A2','B1','C3']} disabled={['E5']} onSlotClick={() => {}} slotSize={36} />
);
export const Plate96 = () => (
  <BoxGrid title="Primer plate 2" caption="48 / 96" rows={8} cols={12} filled={filled96} found="E3" slotSize={22} />
);
