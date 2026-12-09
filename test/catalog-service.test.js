import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCatalogEntries } from '../js/services/catalog-service.js';

const FALLBACK = [ { id: 'fallback' } ];
const okResponse = ( body ) => ( { ok: true, json: async () => body } );

test( 'catalog entries from a successful response are returned', async () => {
  const entries = [ { id: 'a' }, { id: 'b' } ];
  const result = await resolveCatalogEntries( Promise.resolve( okResponse( { projects: entries } ) ), 'projects', FALLBACK );
  assert.equal( result, entries );
} );

test( 'the requested key is used, so research topics and projects stay separate', async () => {
  const topics = [ { id: 't' } ];
  const response = okResponse( { projects: [ { id: 'p' } ], topics } );
  assert.equal( await resolveCatalogEntries( Promise.resolve( response ), 'topics', FALLBACK ), topics );
} );

test( 'an empty array, missing key, or non-array value falls back', async () => {
  for ( const body of [ { projects: [] }, {}, { projects: 'nope' }, { projects: { id: 'x' } }, null, [] ] ) {
    const result = await resolveCatalogEntries( Promise.resolve( okResponse( body ) ), 'projects', FALLBACK );
    assert.equal( result, FALLBACK );
  }
} );

test( 'a failed fetch (null response, as produced by the offline catch) falls back', async () => {
  assert.equal( await resolveCatalogEntries( Promise.resolve( null ), 'projects', FALLBACK ), FALLBACK );
  assert.equal( await resolveCatalogEntries( Promise.resolve( undefined ), 'projects', FALLBACK ), FALLBACK );
} );

test( 'a non-ok HTTP response falls back without reading the body', async () => {
  let bodyRead = false;
  const response = { ok: false, json: async () => { bodyRead = true; return { projects: [ { id: 'x' } ] }; } };
  assert.equal( await resolveCatalogEntries( Promise.resolve( response ), 'projects', FALLBACK ), FALLBACK );
  assert.equal( bodyRead, false );
} );

test( 'malformed JSON falls back instead of throwing', async () => {
  const response = { ok: true, json: async () => { throw new SyntaxError( 'Unexpected token' ); } };
  assert.equal( await resolveCatalogEntries( Promise.resolve( response ), 'projects', FALLBACK ), FALLBACK );
} );

test( 'a rejected fetch promise falls back instead of throwing', async () => {
  assert.equal( await resolveCatalogEntries( Promise.reject( new TypeError( 'Failed to fetch' ) ), 'projects', FALLBACK ), FALLBACK );
} );

test( 'the fallback is returned by reference so callers keep the bundled array', async () => {
  const result = await resolveCatalogEntries( Promise.resolve( null ), 'topics', FALLBACK );
  assert.strictEqual( result, FALLBACK );
} );
