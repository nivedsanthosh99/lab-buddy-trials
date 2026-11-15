import { Card, Button, StatusChip } from '@labfetch/ui';

export const FreezerCard = () => (
  <div style={{ width: 420 }}>
    <Card title="Freezer −80 #2" subtitle="4 racks · 31 boxes · 2,418 items" actions={<Button variant="primary" size="compact">Open</Button>}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <StatusChip status="success">Running</StatusChip>
        <StatusChip status="warning">3 boxes nearly full</StatusChip>
      </div>
    </Card>
  </div>
);
export const FormSection = () => (
  <div style={{ width: 420 }}>
    <Card title="Custom fields" subtitle="Optional fields shown for plasmids">
      <p style={{ margin: 0, color: 'var(--lf-muted)' }}>Resistance, backbone and insert size. Leave blank if you don't track them.</p>
    </Card>
  </div>
);
