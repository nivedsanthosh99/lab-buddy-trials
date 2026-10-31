import { TextField } from '@labfetch/ui';

export const Search = () => (
  <div style={{ width: 380 }}><TextField variant="search" label="Search samples" placeholder="Name, ID or note" defaultValue="pUC19" /></div>
);
export const WithHint = () => (
  <div style={{ width: 380 }}><TextField label="Sample name" placeholder="As written on the tube" hint="Only the name is required." /></div>
);
export const Mono = () => (
  <div style={{ width: 380 }}><TextField label="Concentration" mono placeholder="50 ng/µL" defaultValue="50 ng/µL" hint="Optional" /></div>
);
export const Error = () => (
  <div style={{ width: 380 }}><TextField label="Slot" mono defaultValue="B4" error="B4 is taken by pUC19-GFP. Pick another slot." /></div>
);
