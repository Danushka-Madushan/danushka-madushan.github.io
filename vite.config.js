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

/**
 * Inlines the compiled first-party CSS chunk directly into `dist/index.html` at build time
 * so initial render completes without an extra render-blocking HTTP round-trip.
 */
function inlineIndexCssPlugin() {
  return {
    name: 'inline-index-css',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset') return;
      let html = String(htmlAsset.source);
      const cssRegex = /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'](\/assets\/main-[^"']+\.css)["'])[^>]*>/i;
      const match = html.match(cssRegex);
      if (!match) return;
      const cssKey = match[1].replace(/^\//, '');
      const cssAsset = bundle[cssKey];
      if (!cssAsset || cssAsset.type !== 'asset') return;
      html = html.replace(match[0], () => `<style>${String(cssAsset.source)}</style>`);
      htmlAsset.source = html;
      delete bundle[cssKey];
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [copyDataDirPlugin(), inlineIndexCssPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        certifications: resolve(import.meta.dirname, 'certifications.html'),
        idea: resolve(import.meta.dirname, 'idea.html'),
      },
    },
  },
});
