import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import docMarkdown from './doc.md?raw';
import { PREFIXES, UNIT_META, solveWva } from './wva.js';

// Subtle app bar elevation on scroll
const appBar = document.getElementById( 'appBar' );
let scrollRaf = true;
let wasScrolled = null;
const updateAppBar = () => {
  scrollRaf = false;
  const scrolled = window.scrollY > 8;
  if ( scrolled !== wasScrolled ) {
    wasScrolled = scrolled;
    appBar.classList.toggle( 'is-scrolled', scrolled );
  }
};
window.addEventListener( 'scroll', () => {
  if ( !scrollRaf ) {
    scrollRaf = true;
    requestAnimationFrame( updateAppBar );
  }
}, { passive: true } );
requestAnimationFrame( updateAppBar );

// Mobile menu toggle
const menuToggle = document.getElementById( 'menuToggle' );
const menuIcon = document.getElementById( 'menuIcon' );
const mobileMenu = document.getElementById( 'mobileMenu' );
if ( menuToggle && mobileMenu && menuIcon ) {
  const closeMenu = () => {
    mobileMenu.classList.remove( 'open' );
    menuToggle.setAttribute( 'aria-expanded', 'false' );
    menuToggle.setAttribute( 'aria-label', 'Open topic menu' );
    menuIcon.textContent = 'menu';
  };
  menuToggle.addEventListener( 'click', () => {
    const open = mobileMenu.classList.toggle( 'open' );
    menuToggle.setAttribute( 'aria-expanded', String( open ) );
    menuToggle.setAttribute( 'aria-label', open ? 'Close topic menu' : 'Open topic menu' );
    menuIcon.textContent = open ? 'close' : 'menu';
  } );
  mobileMenu.querySelectorAll( 'a' ).forEach( a => a.addEventListener( 'click', closeMenu ) );
  document.addEventListener( 'click', ( e ) => {
    if ( !mobileMenu.contains( e.target ) && !menuToggle.contains( e.target ) ) closeMenu();
  } );
  document.addEventListener( 'keydown', ( e ) => {
    if ( e.key === 'Escape' && mobileMenu.classList.contains( 'open' ) ) {
      closeMenu();
      menuToggle.focus();
    }
  } );
}

// Snackbar helper
const snackbarEl = document.getElementById( 'snackbar' );
let snackbarTimer = null;
const showSnackbar = ( message ) => {
  if ( !snackbarEl ) return;
  snackbarEl.innerHTML = '';
  const icon = document.createElement( 'span' );
  icon.className = 'material-symbols-outlined';
  icon.setAttribute( 'aria-hidden', 'true' );
  icon.textContent = 'check_circle';
  const text = document.createElement( 'span' );
  text.textContent = message;
  snackbarEl.append( icon, text );
  snackbarEl.classList.add( 'visible' );
  clearTimeout( snackbarTimer );
  snackbarTimer = setTimeout( () => snackbarEl.classList.remove( 'visible' ), 2400 );
};

// ============================================================
// INTERACTIVE W-V-A PLAYGROUND
// ============================================================
// Limit mode controls to actual segmented buttons; preset chips also carry data-target.
const targetTabs = [ ...document.querySelectorAll( '.mode-tab[data-target]' ) ];
const currentTabs = [ ...document.querySelectorAll( '.mode-tab[data-current]' ) ];
const pfControl = document.getElementById( 'pfControl' );
const pfInput = document.getElementById( 'pfInput' );
const labelA = document.getElementById( 'labelA' );
const labelB = document.getElementById( 'labelB' );
const groupA = document.getElementById( 'groupA' );
const groupB = document.getElementById( 'groupB' );
const inputA = document.getElementById( 'inputA' );
const inputB = document.getElementById( 'inputB' );
const prefixA = document.getElementById( 'prefixA' );
const prefixB = document.getElementById( 'prefixB' );
const resultBanner = document.getElementById( 'resultBanner' );
const resultIcon = document.getElementById( 'resultIcon' );
const resultTitle = document.getElementById( 'resultTitle' );
const resultDetail = document.getElementById( 'resultDetail' );
const resultCopyBox = document.getElementById( 'resultCopyBox' );
const resultCopyText = document.getElementById( 'resultCopyText' );
const btnCopyResult = document.getElementById( 'btnCopyResult' );
const visualSection = document.getElementById( 'visualSection' );
const wvaStepsGrid = document.getElementById( 'wvaStepsGrid' );
const wvaPrefixStrip = document.getElementById( 'wvaPrefixStrip' );
const scaleTableBody = document.getElementById( 'scaleTableBody' );

let currentTarget = 'watts';
let isAc = false;
let currentCopyString = '';

const populateUnitSelect = ( selectEl, unitType, selectedPrefix = 'base' ) => {
  const unitSym = UNIT_META[ unitType ].symbol;
  selectEl.innerHTML = '';
  PREFIXES.forEach( p => {
    const opt = document.createElement( 'option' );
    opt.value = p.id;
    opt.textContent = `${ p.symbol }${ unitSym }`;
    if ( p.id === selectedPrefix ) opt.selected = true;
    selectEl.appendChild( opt );
  } );
};

const syncInputLabels = ( resetPrefixes = false ) => {
  const specs = currentTarget === 'watts'
    ? [ 'volts', 'amps' ]
    : currentTarget === 'amps'
      ? [ 'watts', 'volts' ]
      : [ 'watts', 'amps' ];

  labelA.textContent = UNIT_META[ specs[ 0 ] ].label;
  labelB.textContent = UNIT_META[ specs[ 1 ] ].label;
  // Keep assistive-tech names in step with the visible labels.
  prefixA.setAttribute( 'aria-label', `${ UNIT_META[ specs[ 0 ] ].shortLabel } unit prefix` );
  prefixB.setAttribute( 'aria-label', `${ UNIT_META[ specs[ 1 ] ].shortLabel } unit prefix` );
  populateUnitSelect( prefixA, specs[ 0 ], resetPrefixes ? 'base' : prefixA.value );
  populateUnitSelect( prefixB, specs[ 1 ], resetPrefixes ? 'base' : prefixB.value );
};

const setTargetMode = ( target, { resetPrefixes = false } = {} ) => {
  currentTarget = target;
  targetTabs.forEach( tab => {
    tab.setAttribute( 'aria-pressed', String( tab.dataset.target === currentTarget ) );
  } );
  syncInputLabels( resetPrefixes );
  renderCalculation();
};

const setCurrentMode = ( acEnabled ) => {
  isAc = !!acEnabled;
  currentTabs.forEach( tab => {
    const selected = ( tab.dataset.current === 'ac' ) === isAc;
    tab.setAttribute( 'aria-pressed', String( selected ) );
  } );
  pfControl.hidden = !isAc;
  renderCalculation();
};

const renderCalculation = () => {
  const res = solveWva( {
    target: currentTarget,
    inputAValue: inputA.value,
    inputAPrefix: prefixA.value,
    inputBValue: inputB.value,
    inputBPrefix: prefixB.value,
    isAc,
    powerFactor: pfInput.value
  } );

  groupA.classList.remove( 'is-invalid' );
  groupB.classList.remove( 'is-invalid' );
  [ inputA, inputB, pfInput ].forEach( el => el.removeAttribute( 'aria-invalid' ) );
  resultBanner.classList.remove( 'is-valid', 'is-invalid', 'is-generate' );

  if ( res.empty ) {
    resultCopyBox.hidden = true;
    visualSection.hidden = true;
    resultIcon.textContent = 'info';
    resultTitle.textContent = 'Enter two values above to calculate';
    resultDetail.textContent = 'Pick any preset example above or type your own numbers.';
    return;
  }

  if ( res.error ) {
    resultBanner.classList.add( 'is-invalid' );
    resultCopyBox.hidden = true;
    visualSection.hidden = true;
    resultIcon.textContent = 'cancel';
    resultTitle.textContent = 'Check input values';
    resultDetail.textContent = res.error;
    if ( res.errorField === 'pf' ) {
      pfInput.setAttribute( 'aria-invalid', 'true' );
    } else {
      groupA.classList.add( 'is-invalid' );
      groupB.classList.add( 'is-invalid' );
      inputA.setAttribute( 'aria-invalid', 'true' );
      inputB.setAttribute( 'aria-invalid', 'true' );
    }
    return;
  }

  visualSection.hidden = false;
  resultCopyBox.hidden = false;
  resultBanner.classList.add( 'is-valid' );
  resultIcon.textContent = 'check_circle';

  const sameAsBase = res.bestPrefix.id === 'base';
  resultTitle.textContent = `${ res.targetMeta.shortLabel } = ${ res.bestFormatted }`;
  resultDetail.textContent = sameAsBase
    ? `Calculated using ${ res.formulaPlain }${ res.isAc ? ` (AC PF = ${ res.powerFactor })` : ' (DC / resistive)' }.`
    : `Equals ${ res.baseFormatted } in base units · Formula: ${ res.formulaPlain }`;
  resultCopyText.textContent = res.bestFormatted;
  currentCopyString = res.bestFormatted;

  // Render 3 visual step cards
  wvaStepsGrid.innerHTML = '';
  const stepsData = [
    {
      num: 'Step 1 · Normalize',
      title: 'Convert inputs to base units',
      math: `${ res.step1A }\n${ res.step1B }`,
      highlight: false
    },
    {
      num: 'Step 2 · Compute',
      title: `Apply ${ res.formulaPlain }`,
      math: res.step2Math,
      highlight: true
    },
    {
      num: 'Step 3 · Scale Unit',
      title: 'Pick cleanest SI prefix',
      math: res.step3Math,
      highlight: false
    }
  ];

  stepsData.forEach( st => {
    const card = document.createElement( 'div' );
    card.className = `wva-step-card${ st.highlight ? ' is-highlight' : '' }`;

    const numEl = document.createElement( 'div' );
    numEl.className = 'wva-step-num';
    numEl.textContent = st.num;

    const titleEl = document.createElement( 'div' );
    titleEl.className = 'wva-step-title';
    titleEl.textContent = st.title;

    const mathEl = document.createElement( 'div' );
    mathEl.className = 'wva-step-math';
    mathEl.style.whiteSpace = 'pre-line';
    mathEl.textContent = st.math;

    card.append( numEl, titleEl, mathEl );
    wvaStepsGrid.appendChild( card );
  } );

  // Render 6-cell SI Prefix strip
  wvaPrefixStrip.innerHTML = '';
  scaleTableBody.innerHTML = '';

  res.scaleTable.forEach( row => {
    const cell = document.createElement( 'div' );
    cell.className = `wva-prefix-cell${ row.isBest ? ' is-best' : '' }`;

    const kEl = document.createElement( 'span' );
    kEl.className = 'wva-prefix-k';
    kEl.textContent = `${ row.name } (${ row.pow })`;

    const vEl = document.createElement( 'span' );
    vEl.className = 'wva-prefix-v';
    vEl.textContent = row.formatted;
    vEl.title = row.formatted;

    cell.append( kEl, vEl );
    wvaPrefixStrip.appendChild( cell );

    const tr = document.createElement( 'tr' );
    [
      [ `${ row.name }${ row.isBest ? ' (best fit)' : '' }`, '' ],
      [ row.unit, 'mono' ],
      [ row.pow, 'mono' ],
      [ row.formatted, 'mono' ]
    ].forEach( ( [ text, className ] ) => {
      const td = document.createElement( 'td' );
      if ( className ) td.className = className;
      td.textContent = text;
      tr.appendChild( td );
    } );
    scaleTableBody.appendChild( tr );
  } );
};

// Event listeners
targetTabs.forEach( tab => {
  tab.addEventListener( 'click', () => setTargetMode( tab.dataset.target, { resetPrefixes: true } ) );
  tab.addEventListener( 'keydown', ( e ) => {
    if ( e.key === 'ArrowLeft' || e.key === 'ArrowRight' ) {
      e.preventDefault();
      const idx = targetTabs.indexOf( tab );
      const next = targetTabs[ ( idx + ( e.key === 'ArrowRight' ? 1 : -1 ) + targetTabs.length ) % targetTabs.length ];
      next.focus();
      setTargetMode( next.dataset.target, { resetPrefixes: true } );
    }
  } );
} );

currentTabs.forEach( tab => {
  tab.addEventListener( 'click', () => setCurrentMode( tab.dataset.current === 'ac' ) );
} );

[ inputA, inputB, pfInput ].forEach( el => el.addEventListener( 'input', renderCalculation ) );
[ prefixA, prefixB ].forEach( el => el.addEventListener( 'change', renderCalculation ) );

document.getElementById( 'presetRow' ).addEventListener( 'click', ( e ) => {
  const chip = e.target.closest( '.preset-chip' );
  if ( !chip ) return;
  if ( chip.dataset.clear === 'true' ) {
    inputA.value = '';
    inputB.value = '';
    renderCalculation();
    inputA.focus();
    return;
  }
  currentTarget = chip.dataset.target || 'watts';
  targetTabs.forEach( t => t.setAttribute( 'aria-pressed', String( t.dataset.target === currentTarget ) ) );
  syncInputLabels( false );
  inputA.value = chip.dataset.a || '';
  prefixA.value = chip.dataset.pa || 'base';
  inputB.value = chip.dataset.b || '';
  prefixB.value = chip.dataset.pb || 'base';
  setCurrentMode( chip.dataset.ac === 'true' );
  inputA.focus();
} );

btnCopyResult.addEventListener( 'click', async () => {
  if ( !currentCopyString ) return;
  try {
    await navigator.clipboard.writeText( currentCopyString );
    showSnackbar( `Copied ${ currentCopyString }` );
  } catch ( err ) {
    showSnackbar( 'Unable to access clipboard' );
  }
} );

// Initial render
syncInputLabels( false );
renderCalculation();

// ============================================================
// RENDER DOC.MD USING MARKED + DOMPURIFY + KATEX
// ============================================================
const renderMarkdownWithMath = ( rawMd ) => {
  const mathTokens = [];
  const stashMath = ( expr, displayMode ) => {
    const id = mathTokens.length;
    mathTokens.push( { expr: expr.trim(), displayMode } );
    return `WVA_MATH_TOKEN_${ id }_END`;
  };

  // Extract $$...$$ block math first, then inline $...$
  let tokenized = rawMd.replace( /\$\$([\s\S]+?)\$\$/g, ( _m, expr ) => stashMath( expr, true ) );
  tokenized = tokenized.replace( /\$([^\n$]+?)\$/g, ( _m, expr ) => stashMath( expr, false ) );

  marked.setOptions( { gfm: true, breaks: false } );
  const cleanHtml = DOMPurify.sanitize( marked.parse( tokenized ) );

  return cleanHtml.replace( /WVA_MATH_TOKEN_(\d+)_END/g, ( _m, idxStr ) => {
    const item = mathTokens[ Number( idxStr ) ];
    if ( !item ) return '';
    return katex.renderToString( item.expr, {
      displayMode: item.displayMode,
      throwOnError: false,
      trust: false
    } );
  } );
};

const docContent = document.getElementById( 'docContent' );
if ( docContent && docMarkdown ) {
  docContent.innerHTML = renderMarkdownWithMath( docMarkdown );

  // Wrap Markdown tables cleanly for horizontal scroll on mobile
  docContent.querySelectorAll( 'table' ).forEach( ( table ) => {
    const wrap = document.createElement( 'div' );
    wrap.className = 'table-wrap';
    table.parentNode.insertBefore( wrap, table );
    wrap.appendChild( table );
  } );
}
