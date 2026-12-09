import { defineConfig } from 'vite';
import { cpSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Copies root `data/` files and raw `code-view/` assets (like `doc.md`) into `dist/`
 * after bundling so runtime JSON and Markdown fetches continue to work identically.
 */
export function copyStaticDirsPlugin( {
  rootDir = import.meta.dirname,
  outDir = resolve( rootDir, 'dist' )
} = {} ) {
  return {
    name: 'copy-static-dirs',
    closeBundle() {
      const dataSrc = resolve( rootDir, 'data' );
      const dataDest = resolve( outDir, 'data' );
      if (existsSync(dataSrc)) {
        cpSync(dataSrc, dataDest, { recursive: true });
      }

      const codeViewSrc = resolve( rootDir, 'code-view' );
      const codeViewDest = resolve( outDir, 'code-view' );
      if (existsSync(codeViewSrc)) {
        cpSync(codeViewSrc, codeViewDest, {
          recursive: true,
          filter: (src) => !src.endsWith('.html') && !src.endsWith('.js'),
        });
      }
    },
  };
}

/**
 * Auto-discovers every `code-view/<topic>/index.html` page so future research topics
 * are bundled automatically without manual config edits.
 */
export function getCodeViewInputs( rootDir = import.meta.dirname ) {
  const inputs = {};
  const codeViewDir = resolve( rootDir, 'code-view' );
  if (!existsSync(codeViewDir)) return inputs;

  for (const entry of readdirSync(codeViewDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const htmlPath = resolve(codeViewDir, entry.name, 'index.html');
    if (existsSync(htmlPath)) {
      inputs[`code-view/${entry.name}`] = htmlPath;
    }
  }
  return inputs;
}

/**
 * Inlines the compiled first-party CSS chunk directly into `dist/index.html` at build time
 * so initial render completes without an extra render-blocking HTTP round-trip.
 */
export function inlineIndexCssPlugin() {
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
  plugins: [copyStaticDirsPlugin(), inlineIndexCssPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        certifications: resolve(import.meta.dirname, 'certifications.html'),
        idea: resolve(import.meta.dirname, 'idea.html'),
        ...getCodeViewInputs(),
      },
    },
  },
});
