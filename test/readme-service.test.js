import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createReadmeService,
  parseRepoMeta,
  resolveMarkdownRelativeUrls,
} from '../js/services/readme-service.js';

const NOW = 1_800_000_000_000;
const project = { repo: 'https://github.com/example/demo', branch: 'main' };

const makeStorage = ( initial = {} ) => {
  const values = new Map( Object.entries( initial ) );
  return {
    getItem: ( key ) => values.has( key ) ? values.get( key ) : null,
    setItem: ( key, value ) => values.set( key, value ),
    values,
  };
};

const response = ( body, ok = true, status = 200 ) => ( {
  ok,
  status,
  text: async () => body,
} );

test('repository metadata supports full GitHub URLs and shorthand names', () => {
  assert.deepEqual(
    parseRepoMeta('https://github.com/acme/widget/'),
    { owner: 'acme', repo: 'widget' }
  );
  assert.deepEqual(parseRepoMeta('widget'), {
    owner: 'Danushka-Madushan',
    repo: 'widget',
  });
  assert.deepEqual(parseRepoMeta('acme/widget'), {
    owner: 'acme',
    repo: 'widget',
  });
});

test('relative Markdown images, links, badges, and HTML images resolve against the selected branch', () => {
  const markdown = [
    '![logo](./assets/logo.png)',
    '[Guide](docs/guide.md)',
    '[![status](https://img.shields.io/example)](docs/status.md)',
    '<img class="hero" src="./images/banner.webp">',
    '[external](https://example.com)',
    '[anchor](#top)',
  ].join('\n');

  assert.equal(
    resolveMarkdownRelativeUrls(markdown, 'https://github.com/acme/widget', 'develop'),
    [
      '![logo](https://raw.githubusercontent.com/acme/widget/develop/assets/logo.png)',
      '[Guide](https://github.com/acme/widget/blob/develop/docs/guide.md)',
      '[![status](https://img.shields.io/example)](https://github.com/acme/widget/blob/develop/docs/status.md)',
      '<img class="hero" src="https://raw.githubusercontent.com/acme/widget/develop/images/banner.webp">',
      '[external](https://example.com)',
      '[anchor](#top)',
    ].join('\n')
  );
});

test('fresh README cache is returned without a network request and is branch-specific', async () => {
  const storage = makeStorage();
  storage.setItem(
    'readme_cache_example_demo_main',
    JSON.stringify({ time: NOW, markdown: 'cached README' })
  );
  let fetchCalls = 0;

  const service = createReadmeService({
    storage,
    now: () => NOW,
    fetchImpl: async () => {
      fetchCalls += 1;
      return response('network README');
    },
  });

  assert.equal(await service.fetchLiveReadme(project), 'cached README');
  assert.equal(fetchCalls, 0);
});

test('expired cache is used as a fallback when GitHub is temporarily unavailable', async () => {
  const storage = makeStorage();
  storage.setItem(
    'readme_cache_example_demo_main',
    JSON.stringify({ time: NOW - 10 * 60 * 1000, markdown: 'stale but usable README' })
  );

  const service = createReadmeService({
    storage,
    now: () => NOW,
    fetchImpl: async () => {
      throw new Error('Network unavailable');
    },
  });

  assert.equal(await service.fetchLiveReadme(project), 'stale but usable README');
});

test('force refresh bypasses cache, adds a cache-busting query, and replaces cached content', async () => {
  const storage = makeStorage();
  storage.setItem(
    'readme_cache_example_demo_main',
    JSON.stringify({ time: NOW, markdown: 'old README' })
  );
  const requestedUrls = [];

  const service = createReadmeService({
    storage,
    now: () => NOW,
    fetchImpl: async ( url ) => {
      requestedUrls.push(url);
      return response('fresh README');
    },
  });

  assert.equal(await service.fetchLiveReadme(project, true), 'fresh README');
  assert.deepEqual(requestedUrls, [
    'https://raw.githubusercontent.com/example/demo/main/README.md?_t=' + NOW,
  ]);
  assert.deepEqual(
    JSON.parse(storage.values.get('readme_cache_example_demo_main')),
    { time: NOW, markdown: 'fresh README' }
  );
});

test('main branch falls back to master when the primary README is not found', async () => {
  const requestedUrls = [];
  const service = createReadmeService({
    storage: null,
    now: () => NOW,
    fetchImpl: async ( url ) => {
      requestedUrls.push(url);
      return requestedUrls.length === 1
        ? response('', false, 404)
        : response('master README');
    },
  });

  assert.equal(await service.fetchLiveReadme(project), 'master README');
  assert.deepEqual(requestedUrls, [
    'https://raw.githubusercontent.com/example/demo/main/README.md',
    'https://raw.githubusercontent.com/example/demo/master/README.md',
  ]);
});

test('cache storage failures do not prevent a successful README fetch', async () => {
  const storage = {
    getItem() {
      throw new Error('Storage blocked');
    },
    setItem() {
      throw new Error('Storage quota exceeded');
    },
  };
  const service = createReadmeService({
    storage,
    now: () => NOW,
    fetchImpl: async () => response('README still loads'),
  });

  assert.equal(await service.fetchLiveReadme(project), 'README still loads');
});

test('forced refresh failure is reported instead of silently returning stale content', async () => {
  const storage = makeStorage();
  storage.setItem(
    'readme_cache_example_demo_main',
    JSON.stringify({ time: NOW, markdown: 'stale README' })
  );
  const service = createReadmeService({
    storage,
    now: () => NOW,
    fetchImpl: async () => response('', false, 503),
  });

  await assert.rejects(
    service.fetchLiveReadme(project, true),
    /Could not load README\.md \(HTTP 503\)/
  );
});
