import { defineConfig } from 'vite';
import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Copies the root `data/` directory into `dist/data/` after bundling so runtime
 * fetches (such as `data/projects.json`) continue to work without moving `data/`
 * away from its repository path expected by `idea.html`.
 */
function copyDataDirPlugin() {
  return {
    name: 'copy-data-dir',
    closeBundle() {
      const src = resolve(import.meta.dirname, 'data');
      const dest = resolve(import.meta.dirname, 'dist', 'data');
      if (existsSync(src)) {
        cpSync(src, dest, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [copyDataDirPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        certifications: resolve(import.meta.dirname, 'certifications.html'),
        idea: resolve(import.meta.dirname, 'idea.html'),
      },
    },
  },
});
