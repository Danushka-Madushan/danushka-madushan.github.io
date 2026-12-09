import test from 'node:test';
import assert from 'node:assert/strict';
import {
  README_SKELETON_MARKUP,
  createMarkdownRenderer,
  createReadmeErrorMarkup
} from '../js/services/readme-renderer.js';
import { resolveMarkdownRelativeUrls } from '../js/services/readme-service.js';

const REPO = 'https://github.com/octo/hello';

const createFakeDeps = ( { parse, sanitize } = {} ) => {
  const calls = { setOptions: [], parse: [], sanitize: [] };
  return {
    calls,
    deps: {
      marked: {
        setOptions: ( options ) => calls.setOptions.push( options ),
        parse: parse || ( ( md ) => { calls.parse.push( md ); return `<p>${ md }</p>`; } )
      },
      DOMPurify: {
        sanitize: sanitize || ( ( html, options ) => { calls.sanitize.push( { html, options } ); return `clean:${ html }`; } )
      }
    }
  };
};

test( 'markdown is URL-resolved, parsed with GFM options, and sanitized', async () => {
  const { deps, calls } = createFakeDeps();
  const render = createMarkdownRenderer( { loadDeps: async () => deps } );
  const raw = '![logo](img/logo.png)\n\n[docs](docs/readme.md)';

  const html = await render( raw, REPO, 'main' );

  const resolved = resolveMarkdownRelativeUrls( raw, REPO, 'main' );
  assert.notEqual( resolved, raw, 'relative URLs are rewritten before parsing' );
  assert.deepEqual( calls.setOptions, [ { gfm: true, breaks: false } ] );
  assert.deepEqual( calls.parse, [ resolved ] );
  assert.equal( calls.sanitize.length, 1 );
  assert.deepEqual( calls.sanitize[ 0 ].options, { ADD_ATTR: [ 'target', 'rel', 'align' ] } );
  assert.equal( html, `clean:<p>${ resolved }</p>` );
} );

test( 'markdown libraries are loaded once and reused across renders', async () => {
  const { deps } = createFakeDeps();
  let loads = 0;
  const render = createMarkdownRenderer( { loadDeps: async () => { loads += 1; return deps; } } );

  await render( 'one', REPO, 'main' );
  await render( 'two', REPO, 'main' );

  assert.equal( loads, 1 );
} );

test( 'a failed library load falls back to escaped text and is retried on the next render', async () => {
  const { deps } = createFakeDeps();
  let loads = 0;
  const render = createMarkdownRenderer( {
    loadDeps: async () => {
      loads += 1;
      if ( loads === 1 ) throw new Error( 'chunk failed to load' );
      return deps;
    }
  } );

  const fallback = await render( 'a <b> & c', REPO, 'main' );
  assert.equal( fallback, '<pre style="white-space:pre-wrap; font-family:var(--f-mono);">a &lt;b&gt; &amp; c</pre>' );

  const recovered = await render( 'again', REPO, 'main' );
  assert.match( recovered, /^clean:/ );
  assert.equal( loads, 2 );
} );

test( 'a parser failure also falls back to escaped plain text', async () => {
  const { deps } = createFakeDeps( { parse: () => { throw new Error( 'parse failed' ); } } );
  const render = createMarkdownRenderer( { loadDeps: async () => deps } );

  const html = await render( '<script>alert(1)</script>', REPO, 'main' );

  assert.ok( html.startsWith( '<pre ' ) && html.endsWith( '</pre>' ) );
  assert.doesNotMatch( html, /<script>/ );
  assert.match( html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/ );
} );

test( 'a sanitizer failure falls back instead of returning unsanitized HTML', async () => {
  const { deps } = createFakeDeps( { sanitize: () => { throw new Error( 'sanitize failed' ); } } );
  const render = createMarkdownRenderer( { loadDeps: async () => deps } );

  const html = await render( 'hello <img src=x onerror=alert(1)>', REPO, 'main' );

  assert.doesNotMatch( html, /<img/ );
  assert.match( html, /&lt;img src=x onerror=alert\(1\)&gt;/ );
} );

test( 'README error markup escapes the message and keeps the retry button id', () => {
  const markup = createReadmeErrorMarkup( '<img src=x onerror=alert(1)> & "quoted"' );

  assert.doesNotMatch( markup, /<img/ );
  assert.match( markup, /&lt;img src=x onerror=alert\(1\)&gt; &amp; &quot;quoted&quot;/ );
  assert.match( markup, /id="btnRetryReadme"/ );
  assert.match( markup, /Unable to load README from GitHub/ );
} );

test( 'README error markup uses a default message when none is provided', () => {
  for ( const message of [ undefined, null, '' ] ) {
    assert.match( createReadmeErrorMarkup( message ), /An unexpected error occurred\./ );
  }
} );

test( 'README skeleton markup keeps the loading placeholder structure', () => {
  assert.match( README_SKELETON_MARKUP, /class="md-skeleton"/ );
  assert.match( README_SKELETON_MARKUP, /md-skeleton-title/ );
  assert.equal( ( README_SKELETON_MARKUP.match( /md-skeleton-line/g ) || [] ).length, 5 );
} );
