import test from 'node:test';
import assert from 'node:assert/strict';

import { createResearchCardMarkup } from '../js/services/research-renderer.js';

test( 'research card markup escapes catalog content and limits tags to four', () => {
  const { html, topicUrl } = createResearchCardMarkup( {
    id: 'sample',
    icon: '<svg onload=alert(1)>',
    title: '<img src=x onerror=alert(1)>',
    eyebrow: 'Research & Notes',
    summary: 'Safe <script>alert(1)</script>',
    date: '2026-12',
    tags: [ 'one', 'two', 'three', 'four', 'five' ],
    url: '/code-view/sample/',
    doc: '/code-view/sample/doc.md'
  }, 'https://portfolio.example' );

  assert.equal( topicUrl, 'https://portfolio.example/code-view/sample/' );
  assert.match( html, /&lt;img src=x onerror=alert\(1\)&gt;/ );
  assert.match( html, /Research &amp; Notes/ );
  assert.match( html, /Safe &lt;script&gt;alert\(1\)&lt;\/script&gt;/ );
  assert.equal( ( html.match( /class="project-tag"/g ) || [] ).length, 4 );
  assert.match( html, /href="https:\/\/portfolio\.example\/code-view\/sample\/doc\.md"/ );
  assert.doesNotMatch( html, /<script>|<svg onload|javascript:/ );
} );

test( 'research card rejects unsafe destinations and omits an invalid documentation link', () => {
  const { html, topicUrl } = createResearchCardMarkup( {
    id: 'sample',
    url: 'javascript:alert(1)',
    doc: 'data:text/html,unsafe'
  }, 'https://portfolio.example' );

  assert.equal( topicUrl, '#' );
  assert.match( html, /href="#"/ );
  assert.doesNotMatch( html, /doc\.md|javascript:|data:/ );
} );