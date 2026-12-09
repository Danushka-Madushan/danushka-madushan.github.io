import test from 'node:test';
import assert from 'node:assert/strict';

import { escapeHtml, safeLinkUrl } from '../js/utils/security.js';

const baseUrl = 'https://portfolio.example';

test('escapes HTML text and attribute metacharacters', () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert(1)">&'`),
    '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;&#39;'
  );
});

test('allows same-origin relative paths', () => {
  assert.equal(
    safeLinkUrl('/code-view/w-v-a/', baseUrl),
    'https://portfolio.example/code-view/w-v-a/'
  );
});

test('allows HTTPS external links', () => {
  assert.equal(
    safeLinkUrl('https://github.com/example/project', baseUrl),
    'https://github.com/example/project'
  );
});

test('rejects javascript and other unsafe URL schemes', () => {
  assert.equal(safeLinkUrl('javascript:alert(1)', baseUrl), null);
  assert.equal(safeLinkUrl('data:text/html,<script>alert(1)</script>', baseUrl), null);
  assert.equal(safeLinkUrl('file:///etc/passwd', baseUrl), null);
});

test('rejects insecure external HTTP links and malformed input', () => {
  assert.equal(safeLinkUrl('http://github.com/example/project', baseUrl), null);
  assert.equal(safeLinkUrl('not a valid url with spaces', baseUrl), null);
  assert.equal(safeLinkUrl('', baseUrl), null);
});
