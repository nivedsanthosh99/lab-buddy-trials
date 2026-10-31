import { StatusChip } from '@labfetch/ui';

export const AllStatuses = () => (
  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
    <StatusChip status="success">In stock</StatusChip>
    <StatusChip status="warning">Low stock</StatusChip>
    <StatusChip status="danger">Expired</StatusChip>
    <StatusChip status="info">Shared</StatusChip>
    <StatusChip status="neutral">Plasmid</StatusChip>
  </div>
);
export const ExpiryWording = () => (
  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
    <StatusChip status="warning">Expires in 5 days</StatusChip>
    <StatusChip status="danger">Used up</StatusChip>
    <StatusChip status="info">Pending scan</StatusChip>
  </div>
);
