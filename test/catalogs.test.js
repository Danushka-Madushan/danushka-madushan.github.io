import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const readJson = ( path ) => JSON.parse( readFileSync( new URL( path, import.meta.url ), 'utf8' ) );

test('project catalog has valid unique entries and HTTPS GitHub repositories', () => {
  const catalog = readJson('../data/projects.json');

  assert.equal(Array.isArray(catalog.projects), true);
  assert.ok(catalog.projects.length > 0);

  const ids = catalog.projects.map( project => project.id );
  assert.equal(new Set(ids).size, ids.length, 'project IDs must be unique');

  for ( const project of catalog.projects ) {
    assert.ok(project.id, 'each project needs an ID');
    assert.ok(project.title, `${project.id} needs a title`);
    assert.ok(project.description, `${project.id} needs a description`);
    assert.match(project.repo, /^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/);
    assert.ok(Array.isArray(project.tags));
  }
});

test('research catalog routes point to existing CodeView pages and documentation', () => {
  const catalog = readJson('../data/research.json');

  assert.equal(Array.isArray(catalog.topics), true);
  assert.ok(catalog.topics.length > 0);

  const ids = catalog.topics.map( topic => topic.id );
  assert.equal(new Set(ids).size, ids.length, 'research topic IDs must be unique');

  for ( const topic of catalog.topics ) {
    assert.ok(topic.title, `${topic.id} needs a title`);
    assert.match(topic.url, /^\/code-view\/[a-z0-9-]+\/$/);
    assert.match(topic.doc, /^\/code-view\/[a-z0-9-]+\/doc\.md$/);

    const pagePath = new URL(`../.${topic.url}index.html`, import.meta.url);
    const docPath = new URL(`../.${topic.doc}`, import.meta.url);
    assert.equal(existsSync(pagePath), true, `Missing page for ${topic.id}`);
    assert.equal(existsSync(docPath), true, `Missing documentation for ${topic.id}`);
  }
});
