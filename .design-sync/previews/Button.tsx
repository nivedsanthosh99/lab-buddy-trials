import { Button } from '@labfetch/ui';

const Plus = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;

export const Variants = () => (
  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
    <Button variant="primary">Take out</Button>
    <Button variant="secondary">Move</Button>
    <Button variant="danger">Dispose</Button>
    <Button variant="ghost">Cancel</Button>
  </div>
);
export const Sizes = () => (
  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
    <Button variant="primary" size="compact">Save</Button>
    <Button variant="primary">Save</Button>
    <Button variant="primary" size="large">Save</Button>
  </div>
);
export const WithIcon = () => (
  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
    <Button variant="primary" icon={<Plus />}>Add box</Button>
    <Button icon={<Plus />}>Add sample</Button>
  </div>
);
export const States = () => (
  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
    <Button variant="primary" loading>Printing labels</Button>
    <Button disabled>Move</Button>
  </div>
);
export const FullWidth = () => (
  <div style={{ width: 320 }}><Button variant="primary" fullWidth>Take out pUC19-GFP</Button></div>
);
