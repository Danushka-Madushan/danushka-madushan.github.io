import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProjectSnippet,
  extractReadmeSummary,
  formatCatalogForConfig,
  formatSnippetForConfig
} from '../js/services/config-helper.js';

test( 'README title comes from the first heading and the description from the first plain line', () => {
  const raw = [
    '# Cool Tool',
    '',
    '[![build](https://img.shields.io/x.svg)](https://example.com)',
    '<p align="center">logo</p>',
    '```bash',
    'A fast and friendly tool for doing things.',
    'Second line is ignored.'
  ].join( '\n' );
  const { title, description } = extractReadmeSummary( raw, 'cool-tool' );
  assert.equal( title, 'Cool Tool' );
  // Fence lines are skipped but their content is not; this matches the original behavior.
  assert.equal( description, 'A fast and friendly tool for doing things.' );
} );

test( 'headings, HTML lines, badge lines, and blank lines are skipped for the description', () => {
  const raw = [
    '# My App',
    '',
    '## Features',
    '<div>html</div>',
    '[![badge](x)](y)',
    '   ',
    'Real description here.'
  ].join( '\n' );
  assert.equal( extractReadmeSummary( raw, 'my-app' ).description, 'Real description here.' );
} );

test( 'HTML tags are stripped from the title and Markdown links are reduced to their text', () => {
  const raw = [ '# <b>Bold</b> Title', 'Read the [docs](https://example.com/docs) and <i>enjoy</i>.' ].join( '\n' );
  const { title, description } = extractReadmeSummary( raw, 'repo' );
  assert.equal( title, 'Bold Title' );
  assert.equal( description, 'Read the docs and enjoy.' );
} );

test( 'long descriptions are truncated to 140 characters', () => {
  const raw = `# Title\n${ 'x'.repeat( 300 ) }`;
  assert.equal( extractReadmeSummary( raw, 'repo' ).description.length, 140 );
} );

test( 'a README without a heading keeps the repository name and finds no description', () => {
  assert.deepEqual( extractReadmeSummary( 'Just some text\nmore text', 'my-repo' ), { title: 'my-repo', description: '' } );
  assert.deepEqual( extractReadmeSummary( '', 'my-repo' ), { title: 'my-repo', description: '' } );
  assert.deepEqual( extractReadmeSummary( null, 'my-repo' ), { title: 'my-repo', description: '' } );
} );

test( 'a heading that reduces to nothing does not replace the repository name', () => {
  const { title } = extractReadmeSummary( '# <img src="x">\ntext', 'my-repo' );
  // Title becomes '' after stripping, which createProjectSnippet resolves back to the repo name.
  assert.equal( createProjectSnippet( { owner: 'o', repo: 'my-repo', title, description: '' } ).title, 'my-repo' );
} );

test( 'project snippets use the expected shape and defaults', () => {
  const snippet = createProjectSnippet( { owner: 'octo', repo: 'hello', title: '', description: '' } );
  assert.deepEqual( snippet, {
    id: 'hello',
    repo: 'https://github.com/octo/hello',
    title: 'hello',
    description: 'Repository documentation and features.',
    tags: [ 'Open Source' ],
    branch: 'main',
    featured: false,
    links: { github: 'https://github.com/octo/hello' }
  } );
  const custom = createProjectSnippet( { owner: 'octo', repo: 'hello', title: 'Hello App', description: 'Greets you.' } );
  assert.equal( custom.title, 'Hello App' );
  assert.equal( custom.description, 'Greets you.' );
} );

test( 'config text helpers produce pasteable output', () => {
  const snippet = createProjectSnippet( { owner: 'o', repo: 'r', title: 'R', description: 'D' } );
  const text = formatSnippetForConfig( snippet );
  assert.ok( text.startsWith( '// Paste this project object into data/projects.json:\n{' ) );
  assert.deepEqual( JSON.parse( text.split( '\n' ).slice( 1 ).join( '\n' ) ), snippet );

  const catalog = formatCatalogForConfig( [ snippet ] );
  assert.deepEqual( JSON.parse( catalog ), { version: '1.0', projects: [ snippet ] } );
  assert.ok( catalog.includes( '\n  "projects": [' ), 'catalog JSON keeps two-space indentation' );
} );
