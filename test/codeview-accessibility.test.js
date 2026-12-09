import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readSource = ( path ) => readFileSync( new URL( path, import.meta.url ), 'utf8' );

const pages = [
  {
    name: 'W-V-A',
    markup: readSource( '../code-view/w-v-a/index.html' ),
    script: readSource( '../code-view/w-v-a/main.js' )
  },
  {
    name: 'Luhn',
    markup: readSource( '../code-view/luhn-algorithm/index.html' ),
    script: readSource( '../code-view/luhn-algorithm/main.js' )
  }
];

for ( const page of pages ) {
  test( `${ page.name } mobile menu exposes its state and supports Escape dismissal`, () => {
    assert.match( page.markup, /id="menuToggle" aria-label="Open topic menu"\s+aria-expanded="false" aria-controls="mobileMenu"/ );
    assert.match( page.script, /setAttribute\( 'aria-label', open \? 'Close topic menu' : 'Open topic menu' \)/ );
    assert.match( page.script, /e\.key === 'Escape' && mobileMenu\.classList\.contains\( 'open' \)/ );
    assert.match( page.script, /closeMenu\(\);\s*menuToggle\.focus\(\);/ );
  } );
}

test( 'shared mobile menu is removed from keyboard and accessibility navigation while closed', () => {
  const css = readSource( '../css/research.css' );
  assert.match( css, /\.mobile-menu\s*\{[^}]*visibility:\s*hidden/ );
  assert.match( css, /\.mobile-menu\.open\s*\{[^}]*visibility:\s*visible/ );
  assert.match( css, /visibility 0s linear \.18s/ );
} );

for ( const page of pages ) {
  test( `${ page.name } result live region excludes interactive result actions`, () => {
    assert.match( page.markup, /class="result-main" role="status" aria-live="polite" aria-atomic="true"/ );
    assert.doesNotMatch( page.markup, /class="result-banner[^\"]*" id="resultBanner" role="status"/ );
  } );
}

test( 'Luhn invalid-character help is announced politely and remains associated with its field', () => {
  const markup = pages[1].markup;
  assert.match( markup, /aria-describedby="luhnInputHint luhnInputError"/ );
  assert.match( markup, /id="luhnInputError" aria-live="polite" aria-atomic="true"/ );
} );

test( 'Luhn documentation copy-button icons are hidden from assistive technology', () => {
  const script = pages[1].script;
  assert.equal( ( script.match( /class="material-symbols-outlined" aria-hidden="true"/g ) || [] ).length, 3 );
  assert.doesNotMatch( script, /copyBtn\.innerHTML = '<span class="material-symbols-outlined">/ );
} );