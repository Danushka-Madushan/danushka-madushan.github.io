import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import docMarkdown from './doc.md?raw';
import {
  BAND_ROLES,
  COLOR_BY_ID,
  DEFAULT_BANDS,
  RESISTOR_COLORS,
  calculateCurrentLimitingResistor,
  calculateResistor,
  formatOhms,
  getBandOptions
} from './resistors.js';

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
// INTERACTIVE RESISTOR COLOR CODE PLAYGROUND
// ============================================================
const bandCountTabs = [ ...document.querySelectorAll( '.mode-tab[data-bands]' ) ];
const resistorBody = document.getElementById( 'resistorBody' );
const resistorDiagram = document.getElementById( 'resistorDiagram' );
const resistorBandsTrack = document.getElementById( 'resistorBandsTrack' );
const bandControlsGrid = document.getElementById( 'bandControlsGrid' );
const resultBanner = document.getElementById( 'resultBanner' );
const resultIcon = document.getElementById( 'resultIcon' );
const resultTitle = document.getElementById( 'resultTitle' );
const resultDetail = document.getElementById( 'resultDetail' );
const resultCopyBox = document.getElementById( 'resultCopyBox' );
const resultCopyText = document.getElementById( 'resultCopyText' );
const btnCopyResult = document.getElementById( 'btnCopyResult' );
const visualSection = document.getElementById( 'visualSection' );
const resistorStepsGrid = document.getElementById( 'resistorStepsGrid' );
const colorReferenceBody = document.getElementById( 'colorReferenceBody' );

let currentBandCount = 4;
let currentBands = [ ...DEFAULT_BANDS[ 4 ] ];
let currentCopyString = '';

const formatOptionLabel = ( color, role ) => {
  if ( role === 'digit' ) return `${ color.name } (${ color.digit })`;
  if ( role === 'multiplier' ) return `${ color.name } (${ color.multiplierLabel })`;
  if ( role === 'tolerance' ) return `${ color.name } (±${ color.tolerance }%)`;
  if ( role === 'tcr' ) return `${ color.name } (${ color.tcr } ppm/K)`;
  return color.name;
};

const renderBandControls = () => {
  const roles = BAND_ROLES[ currentBandCount ];
  bandControlsGrid.innerHTML = '';
  bandControlsGrid.style.setProperty( '--band-cols', String( roles.length ) );

  roles.forEach( ( spec, idx ) => {
    const colorId = currentBands[ idx ];
    const color = COLOR_BY_ID[ colorId ];

    const card = document.createElement( 'div' );
    card.className = 'resistor-band-control';

    const label = document.createElement( 'label' );
    label.className = 'resistor-band-label';
    label.htmlFor = `bandSelect-${ idx }`;
    label.textContent = spec.label;

    const selectWrap = document.createElement( 'div' );
    selectWrap.className = 'resistor-select-wrap';

    const swatch = document.createElement( 'span' );
    swatch.className = 'resistor-swatch-dot';
    swatch.setAttribute( 'aria-hidden', 'true' );
    swatch.style.backgroundColor = color ? color.hex : '#CCCCCC';
    swatch.style.borderColor = color ? color.borderHex : '#999999';

    const select = document.createElement( 'select' );
    select.id = `bandSelect-${ idx }`;
    select.className = 'resistor-band-select';
    select.setAttribute( 'aria-label', spec.label );

    getBandOptions( spec.role ).forEach( ( optionColor ) => {
      const option = document.createElement( 'option' );
      option.value = optionColor.id;
      option.textContent = formatOptionLabel( optionColor, spec.role );
      option.selected = optionColor.id === colorId;
      select.appendChild( option );
    } );

    select.addEventListener( 'change', () => {
      currentBands[ idx ] = select.value;
      const nextColor = COLOR_BY_ID[ select.value ];
      if ( nextColor ) {
        swatch.style.backgroundColor = nextColor.hex;
        swatch.style.borderColor = nextColor.borderHex;
      }
      renderCalculation();
    } );

    selectWrap.append( swatch, select );
    card.append( label, selectWrap );
    bandControlsGrid.appendChild( card );
  } );
};

const renderResistorDiagram = ( resolvedBands ) => {
  resistorBody.classList.toggle( 'is-precision', currentBandCount >= 5 );
  resistorBandsTrack.innerHTML = '';
  resistorDiagram.setAttribute( 'aria-label', `${ currentBandCount }-band resistor: ${ resolvedBands.map( ( band ) => band.color.name ).join( ', ' ) }` );

  resolvedBands.forEach( ( band, idx ) => {
    const isToleranceGap = ( currentBandCount === 4 && idx === 3 ) ||
      ( currentBandCount >= 5 && idx === 4 );

    const bandButton = document.createElement( 'button' );
    bandButton.type = 'button';
    bandButton.className = `resistor-band${ isToleranceGap ? ' has-gap-before' : '' }`;
    bandButton.style.backgroundColor = band.color.hex;
    bandButton.style.borderColor = band.color.borderHex;
    bandButton.setAttribute( 'aria-label', `${ band.label}: ${ band.color.name }. Focus its color selector.` );
    bandButton.title = `${ band.label}: ${ band.color.name }`;
    bandButton.addEventListener( 'click', () => {
      document.getElementById( `bandSelect-${ idx }` )?.focus();
    } );
    resistorBandsTrack.appendChild( bandButton );
  } );
};

const renderCalculation = () => {
  const res = calculateResistor( {
    bandCount: currentBandCount,
    bands: currentBands
  } );

  resultBanner.classList.remove( 'is-valid', 'is-invalid', 'is-generate' );

  if ( res.error ) {
    resultBanner.classList.add( 'is-invalid' );
    resultCopyBox.hidden = true;
    visualSection.hidden = true;
    resultIcon.textContent = 'cancel';
    resultTitle.textContent = 'Invalid band selection';
    resultDetail.textContent = res.error;
    return;
  }

  renderResistorDiagram( res.bands );

  visualSection.hidden = false;
  resultCopyBox.hidden = false;
  resultBanner.classList.add( 'is-valid' );
  resultIcon.textContent = 'check_circle';

  const tcrSuffix = res.tcrPpm !== null ? ` · ${ res.tcrPpm } ppm/K` : '';
  resultTitle.textContent = `${ res.formattedResistance } ${ res.formattedTolerance }${ tcrSuffix }`;
  resultDetail.textContent = `Valid range: ${ res.formattedRange }${ res.isDefaultTolerance ? ' (default ±20% for 3-band)' : '' }`;
  resultCopyText.textContent = res.copyText;
  currentCopyString = res.copyText;

  // Render 3 visual step cards
  resistorStepsGrid.innerHTML = '';
  const digitBands = res.bands.filter( ( b ) => b.role === 'digit' );
  const digitDesc = digitBands
    .map( ( b ) => `${ b.color.name } (${ b.color.digit })` )
    .join( ' · ' );

  const stepsData = [
    {
      num: 'Step 1 · Digits',
      title: 'Combine significant digits',
      math: `${ digitDesc }\nCombined digits = ${ res.digitsString }`,
      highlight: false
    },
    {
      num: 'Step 2 · Multiplier',
      title: 'Scale by multiplier band',
      math: `${ res.digitsString } × ${ res.multiplierLabel.replace( /^×/, '' ) }\n= ${ res.formattedResistance }`,
      highlight: true
    },
    {
      num: res.tcrPpm !== null ? 'Step 3 · Tolerance & TCR' : 'Step 3 · Tolerance',
      title: res.tcrPpm !== null ? 'Range & thermal drift' : 'Tolerance window',
      math: res.tcrPpm !== null
        ? `${ res.formattedTolerance } (±${ res.formattedDelta }): ${ res.formattedRange }\nTCR ${ res.tcrPpm } ppm/K → ${ res.formattedDriftPerDegC }/°C (${ res.formattedDrift20C } over +20 °C)`
        : `${ res.formattedTolerance } (±${ res.formattedDelta })\n${ res.formattedRange }`,
      highlight: false
    }
  ];

  stepsData.forEach( ( st ) => {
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
    resistorStepsGrid.appendChild( card );
  } );
};

const setBandCount = ( count ) => {
  currentBandCount = count;
  currentBands = [ ...DEFAULT_BANDS[ count ] ];
  bandCountTabs.forEach( ( tab ) => {
    tab.setAttribute( 'aria-pressed', String( Number( tab.dataset.bands ) === currentBandCount ) );
  } );
  renderBandControls();
  renderCalculation();
};

const renderColorReferenceTable = () => {
  if ( !colorReferenceBody ) return;
  colorReferenceBody.innerHTML = '';

  RESISTOR_COLORS.forEach( ( c ) => {
    const tr = document.createElement( 'tr' );

    const colorTd = document.createElement( 'td' );
    const pill = document.createElement( 'span' );
    pill.className = 'resistor-table-color';
    const dot = document.createElement( 'span' );
    dot.className = 'resistor-swatch-dot';
    dot.setAttribute( 'aria-hidden', 'true' );
    dot.style.backgroundColor = c.hex;
    dot.style.borderColor = c.borderHex;
    const nameSpan = document.createElement( 'span' );
    nameSpan.textContent = c.name;
    pill.append( dot, nameSpan );
    colorTd.appendChild( pill );
    tr.appendChild( colorTd );

    const cells = [
      [ c.digit !== null ? String( c.digit ) : '-', 'mono' ],
      [ c.sinhala, '' ],
      [ c.multiplierLabel, 'mono' ],
      [ c.tolerance !== null ? `±${ c.tolerance }%` : '-', 'mono' ],
      [ c.tcr !== null ? `${ c.tcr }` : '-', 'mono' ]
    ];

    cells.forEach( ( [ text, className ] ) => {
      const td = document.createElement( 'td' );
      if ( className ) td.className = className;
      td.textContent = text;
      tr.appendChild( td );
    } );

    colorReferenceBody.appendChild( tr );
  } );
};

// Event listeners
bandCountTabs.forEach( ( tab ) => {
  tab.addEventListener( 'click', () => setBandCount( Number( tab.dataset.bands ) ) );
  tab.addEventListener( 'keydown', ( e ) => {
    if ( e.key === 'ArrowLeft' || e.key === 'ArrowRight' ) {
      e.preventDefault();
      const idx = bandCountTabs.indexOf( tab );
      const next = bandCountTabs[ ( idx + ( e.key === 'ArrowRight' ? 1 : -1 ) + bandCountTabs.length ) % bandCountTabs.length ];
      next.focus();
      setBandCount( Number( next.dataset.bands ) );
    }
  } );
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
renderColorReferenceTable();
setBandCount( 4 );

// ============================================================
// CURRENT-LIMITING RESISTOR FINDER
// ============================================================
const sourceVoltageInput = document.getElementById( 'sourceVoltageInput' );
const loadVoltageInput = document.getElementById( 'loadVoltageInput' );
const targetCurrentInput = document.getElementById( 'targetCurrentInput' );
const currentLimitError = document.getElementById( 'currentLimitError' );
const currentLimitResult = document.getElementById( 'currentLimitResult' );
const recommendedResistance = document.getElementById( 'recommendedResistance' );
const recommendedSummary = document.getElementById( 'recommendedSummary' );
const recommendedPowerRating = document.getElementById( 'recommendedPowerRating' );
const recommendedResistorPreview = document.getElementById( 'recommendedResistorPreview' );
const recommendedBandUnavailable = document.getElementById( 'recommendedBandUnavailable' );
const currentLimitResultLayout = document.querySelector( '.current-limit-result-layout' );
const recommendedResistorDiagram = document.getElementById( 'recommendedResistorDiagram' );
const recommendedResistorBands = document.getElementById( 'recommendedResistorBands' );
const recommendedBandLabel = document.getElementById( 'recommendedBandLabel' );
const minimumResistanceValue = document.getElementById( 'minimumResistanceValue' );
const nominalCurrentValue = document.getElementById( 'nominalCurrentValue' );
const worstCaseCurrentValue = document.getElementById( 'worstCaseCurrentValue' );
const powerDissipationValue = document.getElementById( 'powerDissipationValue' );
const worstCasePowerValue = document.getElementById( 'worstCasePowerValue' );

const formatCurrent = ( amps ) => {
  if ( amps >= 1 ) return `${ Number( amps.toPrecision( 3 ) ) } A`;
  if ( amps >= 0.001 ) return `${ Number( ( amps * 1000 ).toPrecision( 3 ) ) } mA`;
  return `${ Number( ( amps * 1e6 ).toPrecision( 3 ) ) } µA`;
};

const formatPower = ( watts ) => {
  if ( watts >= 1 ) return `${ Number( watts.toPrecision( 3 ) ) } W`;
  if ( watts >= 0.001 ) return `${ Number( ( watts * 1000 ).toPrecision( 3 ) ) } mW`;
  return `${ Number( ( watts * 1e6 ).toPrecision( 3 ) ) } µW`;
};

const renderCurrentLimitResult = () => {
  const result = calculateCurrentLimitingResistor( {
    supplyVoltage: sourceVoltageInput.valueAsNumber,
    loadVoltage: loadVoltageInput.valueAsNumber,
    targetCurrentMilliAmps: targetCurrentInput.valueAsNumber
  } );

  const inputByField = {
    supplyVoltage: sourceVoltageInput,
    loadVoltage: loadVoltageInput,
    targetCurrentMilliAmps: targetCurrentInput
  };
  Object.values( inputByField ).forEach( ( input ) => input.setAttribute( 'aria-invalid', 'false' ) );

  if ( result.error ) {
    currentLimitError.textContent = result.error;
    currentLimitError.hidden = false;
    currentLimitResult.hidden = true;
    if ( result.errorField && inputByField[ result.errorField ] ) {
      inputByField[ result.errorField ].setAttribute( 'aria-invalid', 'true' );
    }
    return;
  }

  currentLimitError.hidden = true;
  currentLimitResult.hidden = false;
  recommendedResistance.textContent = `${ result.formattedResistance } ±${ result.tolerancePercent }%`;
  recommendedSummary.textContent = `${ result.series } standard value · selected to keep current within ${ formatCurrent( result.targetCurrentA ) }`;
  recommendedPowerRating.textContent = `${ result.recommendedPowerRatingW } W`;
  minimumResistanceValue.textContent = formatOhms( result.minimumResistanceOhms );
  nominalCurrentValue.textContent = formatCurrent( result.nominalCurrentA );
  worstCaseCurrentValue.textContent = formatCurrent( result.worstCaseCurrentA );
  powerDissipationValue.textContent = formatPower( result.nominalPowerW );
  worstCasePowerValue.textContent = `${ formatPower( result.worstCasePowerW ) } at −${ result.tolerancePercent }% tolerance`;

  if ( result.bandColors ) {
    recommendedResistorPreview.hidden = false;
    recommendedBandUnavailable.hidden = true;
    currentLimitResultLayout.classList.remove( 'is-no-preview' );
    recommendedResistorBands.replaceChildren();
    const bandNames = result.bandColors.map( ( colorId ) => COLOR_BY_ID[ colorId ].name );
    result.bandColors.forEach( ( colorId ) => {
      const color = COLOR_BY_ID[ colorId ];
      const band = document.createElement( 'span' );
      band.className = 'resistor-band';
      band.style.backgroundColor = color.hex;
      band.style.borderColor = color.borderHex;
      band.setAttribute( 'aria-hidden', 'true' );
      recommendedResistorBands.appendChild( band );
    } );
    recommendedResistorDiagram.setAttribute( 'aria-label', `Recommended four-band resistor: ${ bandNames.join( ', ' ) }` );
    recommendedBandLabel.textContent = bandNames.join( ' · ' );
  } else {
    recommendedResistorPreview.hidden = true;
    recommendedBandUnavailable.hidden = false;
    currentLimitResultLayout.classList.add( 'is-no-preview' );
  }
};

[ sourceVoltageInput, loadVoltageInput, targetCurrentInput ].forEach( ( input ) => {
  input.addEventListener( 'input', renderCurrentLimitResult );
} );
renderCurrentLimitResult();

// ============================================================
// RENDER DOC.MD USING MARKED + DOMPURIFY + KATEX
// ============================================================
const renderMarkdownWithMath = ( rawMd ) => {
  const mathTokens = [];
  const stashMath = ( expr, displayMode ) => {
    const id = mathTokens.length;
    mathTokens.push( { expr: expr.trim(), displayMode } );
    return `RES_MATH_TOKEN_${ id }_END`;
  };

  let tokenized = rawMd.replace( /\$\$([\s\S]+?)\$\$/g, ( _m, expr ) => stashMath( expr, true ) );
  tokenized = tokenized.replace( /\$([^\n$]+?)\$/g, ( _m, expr ) => stashMath( expr, false ) );

  marked.setOptions( { gfm: true, breaks: false } );
  const cleanHtml = DOMPurify.sanitize( marked.parse( tokenized ) );

  return cleanHtml.replace( /RES_MATH_TOKEN_(\d+)_END/g, ( _m, idxStr ) => {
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

  docContent.querySelectorAll( 'table' ).forEach( ( table ) => {
    const wrap = document.createElement( 'div' );
    wrap.className = 'table-wrap';
    table.parentNode.insertBefore( wrap, table );
    wrap.appendChild( table );
  } );
}
