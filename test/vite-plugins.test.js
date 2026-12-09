import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import {
  copyStaticDirsPlugin,
  getCodeViewInputs,
  inlineIndexCssPlugin
} from '../vite.config.js';

const withTempDir = ( callback ) => {
  const root = mkdtempSync( join( tmpdir(), 'portfolio-vite-plugin-' ) );
  try {
    callback( root );
  } finally {
    rmSync( root, { recursive: true, force: true } );
  }
};

test( 'CSS plugin inlines the first-party main CSS asset and removes its bundle entry', () => {
  const html = {
    type: 'asset',
    source: '<!doctype html><html><head><link rel="stylesheet" href="/assets/main-a1b2c3.css"></head></html>'
  };
  const css = { type: 'asset', source: 'body { color: #123456; }' };
  const bundle = {
    'index.html': html,
    'assets/main-a1b2c3.css': css,
    'assets/research-d4e5f6.css': { type: 'asset', source: '.research { display: block; }' }
  };

  inlineIndexCssPlugin().generateBundle( {}, bundle );

  assert.match( html.source, /<style>body \{ color: #123456; \}<\/style>/ );
  assert.doesNotMatch( html.source, /main-a1b2c3\.css/ );
  assert.equal( bundle['assets/main-a1b2c3.css'], undefined );
  assert.ok( bundle['assets/research-d4e5f6.css'] );
} );

test( 'CSS plugin leaves unmatched stylesheets untouched', () => {
  const html = {
    type: 'asset',
    source: '<link rel="stylesheet" href="/assets/research-a1b2c3.css">'
  };
  const bundle = {
    'index.html': html,
    'assets/research-a1b2c3.css': { type: 'asset', source: '.research {}' }
  };

  inlineIndexCssPlugin().generateBundle( {}, bundle );

  assert.match( html.source, /research-a1b2c3\.css/ );
  assert.ok( bundle['assets/research-a1b2c3.css'] );
} );

test( 'CSS plugin leaves the original HTML link when its matching CSS asset is missing', () => {
  const html = {
    type: 'asset',
    source: '<link rel="stylesheet" href="/assets/main-missing.css">'
  };
  const bundle = { 'index.html': html };

  inlineIndexCssPlugin().generateBundle( {}, bundle );

  assert.match( html.source, /main-missing\.css/ );
  assert.doesNotMatch( html.source, /<style>/ );
} );

test( 'CSS plugin safely ignores missing or non-asset index entries', () => {
  const plugin = inlineIndexCssPlugin();
  assert.doesNotThrow( () => plugin.generateBundle( {}, {} ) );
  assert.doesNotThrow( () => plugin.generateBundle( {}, {
    'index.html': { type: 'chunk', code: 'not an HTML asset' }
  } ) );
} );

test( 'CodeView input discovery includes only topic directories with index.html', () => {
  withTempDir( root => {
    mkdirSync( join( root, 'code-view', 'w-v-a' ), { recursive: true } );
    mkdirSync( join( root, 'code-view', 'luhn-algorithm' ), { recursive: true } );
    mkdirSync( join( root, 'code-view', 'draft-without-page' ), { recursive: true } );
    writeFileSync( join( root, 'code-view', 'w-v-a', 'index.html' ), '<main>WVA</main>' );
    writeFileSync( join( root, 'code-view', 'luhn-algorithm', 'index.html' ), '<main>Luhn</main>' );
    writeFileSync( join( root, 'code-view', 'draft-without-page', 'doc.md' ), '# Draft' );

    const inputs = getCodeViewInputs( root );
    assert.deepEqual( Object.keys( inputs ).sort(), [ 'code-view/luhn-algorithm', 'code-view/w-v-a' ] );
    assert.equal( inputs['code-view/w-v-a'], resolve( root, 'code-view', 'w-v-a', 'index.html' ) );
  } );
} );

test( 'CodeView input discovery returns an empty map when the source directory is absent', () => {
  withTempDir( root => {
    assert.deepEqual( getCodeViewInputs( root ), {} );
  } );
} );

test( 'static-copy plugin copies data and raw documentation but excludes source HTML and JavaScript', () => {
  withTempDir( root => {
    const dataDir = join( root, 'data' );
    const topicDir = join( root, 'code-view', 'sample-topic' );
    const nestedDir = join( topicDir, 'assets' );
    const outDir = join( root, 'build-output' );
    mkdirSync( dataDir, { recursive: true } );
    mkdirSync( nestedDir, { recursive: true } );
    writeFileSync( join( dataDir, 'projects.json' ), '[{"id":"demo"}]' );
    writeFileSync( join( topicDir, 'index.html' ), '<main>source page</main>' );
    writeFileSync( join( topicDir, 'main.js' ), 'console.log("source");' );
    writeFileSync( join( topicDir, 'wva.js' ), 'export const value = 1;' );
    writeFileSync( join( topicDir, 'doc.md' ), '# Topic documentation' );
    writeFileSync( join( nestedDir, 'diagram.svg' ), '<svg></svg>' );

    copyStaticDirsPlugin( { rootDir: root, outDir } ).closeBundle();

    assert.equal( readFileSync( join( outDir, 'data', 'projects.json' ), 'utf8' ), '[{"id":"demo"}]' );
    assert.equal( readFileSync( join( outDir, 'code-view', 'sample-topic', 'doc.md' ), 'utf8' ), '# Topic documentation' );
    assert.equal( readFileSync( join( outDir, 'code-view', 'sample-topic', 'assets', 'diagram.svg' ), 'utf8' ), '<svg></svg>' );
    assert.equal( existsSync( join( outDir, 'code-view', 'sample-topic', 'index.html' ) ), false );
    assert.equal( existsSync( join( outDir, 'code-view', 'sample-topic', 'main.js' ) ), false );
    assert.equal( existsSync( join( outDir, 'code-view', 'sample-topic', 'wva.js' ) ), false );
  } );
} );

test( 'static-copy plugin tolerates missing optional source directories', () => {
  withTempDir( root => {
    const outDir = join( root, 'build-output' );
    assert.doesNotThrow( () => copyStaticDirsPlugin( { rootDir: root, outDir } ).closeBundle() );
    assert.equal( existsSync( outDir ), false );
  } );
} );