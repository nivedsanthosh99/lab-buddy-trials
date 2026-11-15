import { LabFetchRoot, Card, Button, StatusChip, ItemRow } from '@labfetch/ui';

const Screen = () => (
  <Card title="Freezer −80 #2" subtitle="4 racks · 31 boxes" actions={<Button variant="primary">Open</Button>}>
    <ItemRow name="pUC19-GFP" location={['−80 #2', 'Box 4', 'B4']} sampleId="LF-70Q1" status={<StatusChip status="success">In stock</StatusChip>} />
  </Card>
);

export const Light = () => <LabFetchRoot theme="light" style={{ padding: 20 }}><Screen /></LabFetchRoot>;
export const Dark = () => <LabFetchRoot theme="dark" style={{ padding: 20 }}><Screen /></LabFetchRoot>;
export const HighContrast = () => <LabFetchRoot theme="light" contrast="high" style={{ padding: 20 }}><Screen /></LabFetchRoot>;
