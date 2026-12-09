import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readSource = ( path ) => readFileSync( new URL( path, import.meta.url ), 'utf8' );

const markup = readSource( '../code-view/w-v-a/index.html' );
const script = readSource( '../code-view/w-v-a/main.js' );
const styles = readSource( '../css/research.css' );

test( 'WVA segmented mode controls use labelled toggle-button groups, not tab roles', () => {
  assert.match( markup, /class="mode-tabs" role="group" aria-label="Target quantity to solve"/ );
  assert.match( markup, /class="mode-tabs" role="group" aria-label="Current type"/ );
  assert.match( markup, /id="tabWatts" aria-pressed="true" data-target="watts"/ );
  assert.match( markup, /id="tabDc" aria-pressed="true" data-current="dc"/ );
  assert.doesNotMatch( markup, /role="tablist"|role="tab"|aria-selected=/ );
} );

test( 'WVA mode handlers exclude preset chips and synchronize pressed state', () => {
  assert.match( script, /querySelectorAll\( '\.mode-tab\[data-target\]' \)/ );
  assert.match( script, /querySelectorAll\( '\.mode-tab\[data-current\]' \)/ );
  assert.doesNotMatch( script, /querySelectorAll\( '\[data-target\]' \)/ );
  assert.match( script, /setAttribute\( 'aria-pressed', String\( tab\.dataset\.target === currentTarget \) \)/ );
  assert.match( script, /setAttribute\( 'aria-pressed', String\( selected \) \)/ );
} );

test( 'shared segmented-control styles support both true tabs and pressed selection buttons', () => {
  assert.match( styles, /\.mode-tab\[aria-selected="true"\],\s*\.mode-tab\[aria-pressed="true"\]/ );
} );