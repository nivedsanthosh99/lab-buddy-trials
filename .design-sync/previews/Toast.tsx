import { Toast } from '@labfetch/ui';

export const Tones = () => (
  <div style={{ display: 'grid', gap: 12, width: 460 }}>
    <Toast tone="success" title="Good find! Took out pUC19-GFP" message="−80 #2 › Box 4 › B4" actionLabel="Undo" />
    <Toast tone="info" title="3 labels sent to the printer" />
    <Toast tone="warning" title="Box 4 is nearly full" message="2 slots left" actionLabel="Find space" />
    <Toast tone="danger" title="Couldn't reach the label printer" message="Check it's on, then try again." actionLabel="Retry" />
  </div>
);
