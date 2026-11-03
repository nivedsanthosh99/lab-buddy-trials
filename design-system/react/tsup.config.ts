import { defineConfig } from 'tsup';
export default defineConfig({
  entry: ['src/index.ts'], format: ['esm'], dts: true, sourcemap: false, clean: false,
  external: ['react', 'react-dom', 'react/jsx-runtime'], target: 'es2020',
});
