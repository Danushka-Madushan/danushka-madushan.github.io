import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readSource = ( path ) => readFileSync( new URL( path, import.meta.url ), 'utf8' );

const markup = readSource( '../code-view/luhn-algorithm/index.html' );
const script = readSource( '../code-view/luhn-algorithm/main.js' );

test( 'Luhn mode choices use a labelled toggle-button group rather than tab roles', () => {
  assert.match( markup, /class="mode-tabs" role="group" aria-label="Luhn calculator mode"/ );
  assert.match( markup, /id="tabVerify" aria-pressed="true" data-mode="verify"/ );
  assert.match( markup, /id="tabGenerate" aria-pressed="false" data-mode="generate"/ );
  assert.doesNotMatch( markup, /role="tablist"|role="tab"|aria-selected=/ );
} );

test( 'Luhn mode changes keep the pressed state synchronized', () => {
  assert.match( script, /tabVerify\.setAttribute\( 'aria-pressed', String\( isVerify \) \)/ );
  assert.match( script, /tabGenerate\.setAttribute\( 'aria-pressed', String\( !isVerify \) \)/ );
  assert.match( script, /if \( e\.key === 'ArrowLeft' \|\| e\.key === 'ArrowRight' \)/ );
} );