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
  },
  {
    name: 'Resistors',
    markup: readSource( '../code-view/resistors/index.html' ),
    script: readSource( '../code-view/resistors/main.js' )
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

test( 'Resistors page keeps its mnemonic reference and editable band dropdowns without Sinhala option labels', () => {
  const markup = pages[2].markup;
  const script = pages[2].script;
  const css = readSource( '../css/research.css' );
  const notes = readSource( '../code-view/resistors/doc.md' );

  assert.doesNotMatch( markup, /<div class="fact-k">Sinhala Mnemonic \(0–9\)<\/div>/ );
  assert.match( markup, /class="resistor-controls-grid" id="bandControlsGrid"/ );
  assert.match( script, /document\.createElement\( 'select' \)/ );
  assert.match( script, /currentBands\[ idx \] = select\.value/ );
  assert.doesNotMatch( script, /color\.sinhala|optionColor\.sinhala/ );
  assert.match( markup, /View Sinhala mnemonic &amp; full color code table \(0–9\)/ );
  assert.match( notes, /The Sri Lankan Memory Trick/ );
  assert.match( notes, /කඳු රට තැඹිලි කඩන කොට නින්ද අපට සුවයි/ );
  assert.match( markup, /href="https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.brandoncano\.resistancecalculator"/ );
  assert.match( markup, /class="recommended-app-icon" aria-hidden="true"/ );
  assert.match( markup, /<svg class="google-play-mark"[^>]*viewBox="0 0 40 40"/ );
  assert.match( markup, /Android App · Google Play/ );
  assert.match( css, /\.recommended-app-icon\s*\{[^}]*width:\s*52px[^}]*height:\s*52px/ );
  const mobileStyles = css.slice( css.lastIndexOf( '@media (max-width: 540px)' ) );
  assert.match( mobileStyles, /\.recommended-app-link\s*\{[^}]*width:\s*100%/s );
} );

test( 'Resistor current-limit calculator exposes labelled voltage/current inputs and a live recommendation', () => {
  const markup = pages[2].markup;
  const script = pages[2].script;

  assert.match( markup, /id="sourceVoltageInput" type="number"/ );
  assert.match( markup, /id="loadVoltageInput" type="number"/ );
  assert.match( markup, /id="targetCurrentInput" type="number"/ );
  assert.match( markup, /id="currentLimitResult" aria-live="polite"/ );
  assert.match( markup, /id="recommendedResistorBands"/ );
  assert.match( markup, /id="recommendedBandUnavailable" hidden/ );
  assert.match( script, /calculateCurrentLimitingResistor\(/ );
  assert.match( script, /input\.addEventListener\( 'input', renderCurrentLimitResult \)/ );
} );

test( 'shared research and certifications stylesheets enforce reduced-motion and mobile responsive safeguards', () => {
  const researchCss = readSource( '../css/research.css' );
  const certsCss = readSource( '../css/certifications.css' );

  assert.match( researchCss, /@media \(prefers-reduced-motion: reduce\)/ );
  assert.match( certsCss, /@media \(prefers-reduced-motion: reduce\)/ );
  assert.match( certsCss, /\[hidden\]\s*\{\s*display:\s*none\s*!important/ );
  assert.match( researchCss, /\.mode-tabs\s*\{[^}]*flex-wrap:\s*wrap/ );
  assert.match( researchCss, /font-size:\s*max\(1rem,\s*16px\)/ );
  assert.match( researchCss, /\.resistor-body\s*\{[^}]*width:\s*min\(256px,\s*calc\(100% - 28px\)\)/ );
} );