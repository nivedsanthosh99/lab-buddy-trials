import { SampleId } from '@labfetch/ui';

export const Tag = () => (
  <div style={{ display: 'flex', gap: 8 }}><SampleId value="LF-70Q1" /><SampleId value="LF-8B5S" /><SampleId value="LF-1lI0" /></div>
);
export const Plain = () => <SampleId value="LF-70Q1" appearance="plain" />;
