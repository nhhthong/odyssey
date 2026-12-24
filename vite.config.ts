import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
const here = import.meta.dirname;
/** `--mode toon` builds the rubber-hose trial: the same game with src/toon in place of src/view. */
const toon: Plugin = { name: 'toon', enforce: 'pre', resolveId: id => (id === './view/index.ts' ? resolve(here, 'src/toon/index.ts') : null) };
// One self-contained HTML file: it opens from disk and needs no server.
export default defineConfig(({ mode }) => ({ base: './', plugins: [mode === 'toon' && toon, viteSingleFile()], build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 5000, outDir: mode === 'toon' ? 'dist-toon' : 'dist' } }));
