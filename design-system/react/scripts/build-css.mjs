// Builds dist/labfetch.css: the design-system tokens (../tokens/labfetch.css) + component styles (src/components.css).
// Token selectors are widened so <LabFetchRoot theme="dark"> works on any element, not only <html>.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const tokens = readFileSync(new URL('../../tokens/labfetch.css', import.meta.url), 'utf8')
  .replaceAll(':root {', ':root, .lf-root {')
  .replaceAll(':root:not([data-theme="light"])', ':root:not([data-theme="light"]), .lf-root:not([data-theme="light"])')
  .replaceAll(':root[data-theme="dark"]', ':root[data-theme="dark"], .lf-root[data-theme="dark"]')
  .replaceAll(':root[data-contrast="high"]:not([data-theme="light"])', ':root[data-contrast="high"]:not([data-theme="light"]), .lf-root[data-contrast="high"]:not([data-theme="light"])')
  .replaceAll(':root[data-contrast="high"][data-theme="dark"]', ':root[data-contrast="high"][data-theme="dark"], .lf-root[data-contrast="high"][data-theme="dark"]')
  .replaceAll(':root[data-contrast="high"] {', ':root[data-contrast="high"], .lf-root[data-contrast="high"] {')
  .replaceAll(':root:not([data-contrast="normal"])', ':root:not([data-contrast="normal"]), .lf-root:not([data-contrast="normal"])')
  .replace('--lf-font-sans: "Atkinson Hyperlegible Next",', '--lf-font-sans: "Atkinson Hyperlegible Next Variable",');
const components = readFileSync(new URL('../src/components.css', import.meta.url), 'utf8');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/labfetch.css', import.meta.url), `${tokens}\n${components}`);
console.log('wrote dist/labfetch.css');
