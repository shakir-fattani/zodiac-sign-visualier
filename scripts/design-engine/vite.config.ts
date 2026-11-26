import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    outDir: fileURLToPath(new URL('../../docs/design/hackathon', import.meta.url)),
    emptyOutDir: false,
    lib: { entry: fileURLToPath(new URL('./entry.ts', import.meta.url)), name: 'SkyEngineBundle', formats: ['iife'], fileName: () => 'sky-engine.js' },
  },
});
