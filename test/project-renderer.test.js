import test from 'node:test';
import assert from 'node:assert/strict';
import { countProjectsByFilter, createProjectCardMarkup, getIconForProject, matchesProjectFilter } from '../js/services/project-renderer.js';
import { readFileSync } from 'node:fs';

test( 'project icons retain the existing tag-based mapping', () => {
  assert.equal( getIconForProject( { tags: [ 'C++' ] } ), 'code' );
  assert.equal( getIconForProject( { tags: [ 'ESP32' ] } ), 'sensors' );
  assert.equal( getIconForProject( { tags: [ 'Deno Deploy' ] } ), 'cloud_sync' );
  assert.equal( getIconForProject( { tags: [ 'Browser Extension' ] } ), 'extension' );
  assert.equal( getIconForProject( { tags: [ 'React' ] } ), 'terminal' );
  assert.equal( getIconForProject( { tags: [ 'Kotlin' ] } ), 'phone_android' );
  assert.equal( getIconForProject( { tags: [] } ), 'folder_code' );
} );

test( 'project filters preserve the existing category rules', () => {
  const cpp = { tags: [ 'C++', 'CLI' ] };
  const ts = { tags: [ 'TypeScript', 'React' ] };
  const iot = { tags: [ 'ESP32', 'Hardware' ] };
  const cloud = { tags: [ 'Deno Deploy' ] };
  assert.equal( matchesProjectFilter( cpp, 'cpp' ), true );
  assert.equal( matchesProjectFilter( ts, 'ts' ), true );
  assert.equal( matchesProjectFilter( iot, 'iot' ), true );
  assert.equal( matchesProjectFilter( cloud, 'cloud' ), true );
  assert.equal( matchesProjectFilter( { featured: true }, 'featured' ), true );
  assert.equal( matchesProjectFilter( { featured: false }, 'featured' ), false );
  assert.equal( matchesProjectFilter( cpp, 'unknown' ), true );
} );

// Reference implementation of the per-tag count rules used before counts were
// consolidated onto matchesProjectFilter. Kept here to prove the two agree.
const legacyCounts = ( projects ) => {
  const has = ( p, words ) => ( p.tags || [] ).some( t => words.some( w => t.toLowerCase().includes( w ) ) );
  return {
    all: projects.length,
    featured: projects.filter( p => !!p.featured ).length,
    cpp: projects.filter( p => has( p, [ 'c++', 'game' ] ) ).length,
    ts: projects.filter( p => has( p, [ 'typescript', 'react', 'javascript' ] ) ).length,
    iot: projects.filter( p => has( p, [ 'iot', 'hardware', 'arduino', 'esp32' ] ) ).length,
    cloud: projects.filter( p => has( p, [ 'cloud', 'deno', 'worker', 'automation', 'cli' ] ) ).length
  };
};

test( 'filter badge counts match the grid filter rules for the real catalog', () => {
  const { projects } = JSON.parse( readFileSync( new URL( '../data/projects.json', import.meta.url ), 'utf8' ) );
  const counts = countProjectsByFilter( projects );
  assert.deepEqual( counts, legacyCounts( projects ) );
  for ( const key of Object.keys( counts ) ) {
    assert.equal( counts[ key ], projects.filter( p => matchesProjectFilter( p, key ) ).length );
  }
} );

test( 'filter badge counts handle missing tags, mixed case, and invalid input', () => {
  const projects = [
    { tags: [ 'c++' ], featured: true },
    { tags: [ 'REACT', 'Cloud' ] },
    { featured: true },
    { tags: [] }
  ];
  assert.deepEqual( countProjectsByFilter( projects ), legacyCounts( projects ) );
  assert.deepEqual( countProjectsByFilter( [] ), { all: 0, featured: 0, cpp: 0, ts: 0, iot: 0, cloud: 0 } );
  assert.deepEqual( countProjectsByFilter( undefined ), { all: 0, featured: 0, cpp: 0, ts: 0, iot: 0, cloud: 0 } );
} );

test( 'project card markup escapes catalog content and validates repository links', () => {
  const markup = createProjectCardMarkup( {
    id: '<script>alert(1)</script>',
    repo: 'https://github.com/example/repo',
    title: '<img src=x onerror=alert(1)>',
    description: 'Safe & sound',
    branch: 'main" onmouseover="alert(1)',
    stars: 12,
    featured: true,
    tags: [ '<svg onload=alert(1)>', 'C++' ],
    links: { github: 'javascript:alert(1)' }
  }, 'https://portfolio.example' );

  assert.match( markup, /&lt;img src=x onerror=alert\(1\)&gt;/ );
  assert.match( markup, /Safe &amp; sound/ );
  assert.match( markup, /href="#"/ );
  assert.doesNotMatch( markup, /<script>|<svg onload|javascript:/ );
  assert.match( markup, /btn-view-readme/ );
  assert.match( markup, /rel="noopener noreferrer"/ );
} );