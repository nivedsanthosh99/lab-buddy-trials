import { Logo } from '@labfetch/ui';

export const Lockup = () => <Logo variant="lockup" size={48} />;
export const Sizes = () => (
  <div style={{ display: 'flex', gap: 16, alignItems: 'end' }}>
    <Logo variant="icon" size={64} /><Logo variant="icon" size={32} /><Logo variant="icon" size={16} />
  </div>
);
export const OneColour = () => (
  <div style={{ display: 'flex', gap: 16 }}>
    <div style={{ background: '#fff', padding: 10, borderRadius: 8, border: '1px solid #ccc' }}><Logo variant="mono-black" size={56} /></div>
    <div style={{ background: '#000', padding: 10, borderRadius: 8 }}><Logo variant="mono-white" size={56} /></div>
  </div>
);
