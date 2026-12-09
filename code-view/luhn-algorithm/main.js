import { marked } from 'marked';
import DOMPurify from 'dompurify';
import docMarkdown from './doc.md?raw';
import { analyzeLuhn } from './luhn.js';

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

// Interactive Lab UI Wiring
const luhnInput = document.getElementById( 'luhnInput' );
const luhnInputLabel = document.getElementById( 'luhnInputLabel' );
const luhnInputError = document.getElementById( 'luhnInputError' );
const tabVerify = document.getElementById( 'tabVerify' );
const tabGenerate = document.getElementById( 'tabGenerate' );
const resultBanner = document.getElementById( 'resultBanner' );
const resultIcon = document.getElementById( 'resultIcon' );
const resultTitle = document.getElementById( 'resultTitle' );
const resultDetail = document.getElementById( 'resultDetail' );
const generatedBox = document.getElementById( 'generatedBox' );
const generatedPayloadText = document.getElementById( 'generatedPayloadText' );
const generatedCheckDigit = document.getElementById( 'generatedCheckDigit' );
const btnCopyGenerated = document.getElementById( 'btnCopyGenerated' );
const visualSection = document.getElementById( 'visualSection' );
const digitFlow = document.getElementById( 'digitFlow' );
const equationBox = document.getElementById( 'equationBox' );
const stepTableBody = document.getElementById( 'stepTableBody' );

let currentMode = 'verify';
let currentFullGenerated = '';

const setMode = ( mode ) => {
  currentMode = mode === 'generate' ? 'generate' : 'verify';
  const isVerify = currentMode === 'verify';
  tabVerify.setAttribute( 'aria-pressed', String( isVerify ) );
  tabGenerate.setAttribute( 'aria-pressed', String( !isVerify ) );
  luhnInputLabel.textContent = isVerify
    ? 'Enter a full number to check'
    : 'Enter payload digits (without the final check digit)';
  renderAnalysis();
};

const renderAnalysis = () => {
  const res = analyzeLuhn( luhnInput.value, currentMode );

  if ( res.hasInvalidChars ) {
    luhnInput.setAttribute( 'aria-invalid', 'true' );
    luhnInputError.textContent = 'Non-digit characters ignored - enter digits 0–9 (spaces/dashes optional).';
    luhnInputError.style.display = 'block';
  } else {
    luhnInput.removeAttribute( 'aria-invalid' );
    luhnInputError.style.display = 'none';
  }

  resultBanner.classList.remove( 'is-valid', 'is-invalid', 'is-generate' );

  if ( res.empty ) {
    generatedBox.hidden = true;
    visualSection.hidden = true;
    resultIcon.textContent = 'info';
    resultTitle.textContent = 'Enter digits above to see the step-by-step math';
    resultDetail.textContent = 'Try clicking one of the sample numbers above or typing your own digits.';
    return;
  }

  visualSection.hidden = false;

  if ( res.mode === 'generate' ) {
    resultBanner.classList.add( 'is-generate' );
    resultIcon.textContent = 'calculate';
    resultTitle.textContent = `Check Digit = ${ res.checkDigit }`;
    resultDetail.textContent = `Payload sum is ${ res.payloadSum }. Adding check digit ${ res.checkDigit } brings the total to ${ res.total } (${ res.total } % 10 = 0).`;
    generatedBox.hidden = false;
    generatedPayloadText.textContent = res.digits;
    generatedCheckDigit.textContent = String( res.checkDigit );
    currentFullGenerated = res.fullNumber;
  } else {
    generatedBox.hidden = true;
    if ( res.digits.length < 2 ) {
      resultBanner.classList.add( 'is-invalid' );
      resultIcon.textContent = 'info';
      resultTitle.textContent = 'Enter at least 2 digits';
      resultDetail.textContent = 'Luhn validation needs at least 1 payload digit and 1 check digit.';
    } else if ( res.valid ) {
      resultBanner.classList.add( 'is-valid' );
      resultIcon.textContent = 'check_circle';
      resultTitle.textContent = `Valid Luhn Checksum (${ res.digits.length } digits)`;
      resultDetail.textContent = `Total sum is ${ res.total }, and ${ res.total } % 10 = 0. Last digit (${ res.checkDigit }) matches.`;
    } else {
      resultBanner.classList.add( 'is-invalid' );
      resultIcon.textContent = 'cancel';
      resultTitle.textContent = `Invalid Luhn Checksum (remainder ${ res.total % 10 })`;
      resultDetail.textContent = `Total sum is ${ res.total } (${ res.total } % 10 = ${ res.total % 10 } ≠ 0). Expected check digit for prefix ${ res.digits.slice( 0, -1 ) } is ${ res.expectedCheckDigit }.`;
    }
  }

  // Render digit tiles cleanly via DOM nodes
  digitFlow.innerHTML = '';
  const frag = document.createDocumentFragment();
  res.steps.forEach( ( st ) => {
    const tile = document.createElement( 'div' );
    tile.className = 'digit-tile';
    if ( st.isCheckSlot ) tile.classList.add( 'is-check-slot' );
    else if ( st.isDoubled ) tile.classList.add( 'is-doubled' );

    const posEl = document.createElement( 'span' );
    posEl.className = 'tile-offset';
    posEl.textContent = `pos ${ st.offsetFromRight }`;

    const digitEl = document.createElement( 'span' );
    digitEl.className = 'tile-digit';
    digitEl.textContent = String( st.digit );

    const opEl = document.createElement( 'span' );
    opEl.className = 'tile-op';
    if ( st.isCheckSlot ) {
      opEl.textContent = res.mode === 'generate' ? 'Check' : 'CHK · ×1';
    } else if ( st.isDoubled ) {
      opEl.textContent = st.doubledRaw >= 10
        ? `×2=${ st.doubledRaw }→${ st.contrib }`
        : `×2=${ st.contrib }`;
    } else {
      opEl.textContent = 'Keep ×1';
    }

    const contribEl = document.createElement( 'span' );
    contribEl.className = 'tile-contrib';
    contribEl.textContent = `+${ st.contrib }`;

    tile.append( posEl, digitEl, opEl, contribEl );
    frag.appendChild( tile );
  } );
  digitFlow.appendChild( frag );

  // Human-readable 3-line summary equation box
  const evenTerms = res.steps.filter( s => !s.isDoubled ).map( s => s.contrib );
  const oddTerms = res.steps.filter( s => s.isDoubled ).map( s => s.contrib );
  equationBox.innerHTML = '';

  const line1 = document.createElement( 'div' );
  line1.className = 'equation-line';
  line1.innerHTML = `<strong>1. Even-offset digits (keep):</strong> <code>${ evenTerms.join( ' + ' ) || '0' } = ${ res.keptSum }</code>`;

  const line2 = document.createElement( 'div' );
  line2.className = 'equation-line';
  line2.innerHTML = `<strong>2. Odd-offset digits (doubled &amp; reduced):</strong> <code>${ oddTerms.join( ' + ' ) || '0' } = ${ res.doubledSum }</code>`;

  const line3 = document.createElement( 'div' );
  line3.className = 'equation-line';
  const mod = res.total % 10;
  line3.innerHTML = res.mode === 'generate'
    ? `<strong>3. Final sum with check digit ${ res.checkDigit }:</strong> <code>${ res.keptSum } + ${ res.doubledSum } = ${ res.total }</code> · <code>${ res.total } % 10 = 0</code>`
    : `<strong>3. Combined total &amp; Mod 10 test:</strong> <code>${ res.keptSum } + ${ res.doubledSum } = ${ res.total }</code> · <code>${ res.total } % 10 = ${ mod } (${ mod === 0 ? 'Valid' : 'Invalid' })</code>`;

  equationBox.append( line1, line2, line3 );

  // Populate accessible table
  stepTableBody.innerHTML = '';
  const rowFrag = document.createDocumentFragment();
  res.steps.forEach( ( st ) => {
    const tr = document.createElement( 'tr' );
    const ruleText = st.isCheckSlot
      ? ( res.mode === 'generate' ? 'Generated Check Digit' : 'Even offset (Check Digit)' )
      : ( st.isDoubled ? 'Odd offset (Double × 2)' : 'Even offset (Keep)' );
    tr.innerHTML = `
      <td class="mono">${ st.index }</td>
      <td class="mono">${ st.offsetFromRight }</td>
      <td class="mono"><strong>${ st.digit }</strong></td>
      <td>${ ruleText }</td>
      <td class="mono">${ st.calculation }</td>
      <td class="mono"><strong>${ st.contrib }</strong></td>
    `;
    rowFrag.appendChild( tr );
  } );
  stepTableBody.appendChild( rowFrag );
};

tabVerify.addEventListener( 'click', () => setMode( 'verify' ) );
tabGenerate.addEventListener( 'click', () => setMode( 'generate' ) );
[ tabVerify, tabGenerate ].forEach( ( tab ) => {
  tab.addEventListener( 'keydown', ( e ) => {
    if ( e.key === 'ArrowLeft' || e.key === 'ArrowRight' ) {
      e.preventDefault();
      const next = tab === tabVerify ? tabGenerate : tabVerify;
      next.focus();
      setMode( next.dataset.mode );
    }
  } );
} );

luhnInput.addEventListener( 'input', renderAnalysis );

document.getElementById( 'presetRow' ).addEventListener( 'click', ( e ) => {
  const chip = e.target.closest( '.preset-chip' );
  if ( !chip ) return;
  const val = chip.getAttribute( 'data-value' ) ?? '';
  const targetMode = chip.getAttribute( 'data-mode' );
  luhnInput.value = val;
  if ( targetMode ) {
    setMode( targetMode );
  } else {
    renderAnalysis();
  }
  luhnInput.focus();
} );

btnCopyGenerated.addEventListener( 'click', async () => {
  if ( !currentFullGenerated ) return;
  try {
    await navigator.clipboard.writeText( currentFullGenerated );
    showSnackbar( `Copied ${ currentFullGenerated }` );
  } catch ( err ) {
    showSnackbar( 'Unable to access clipboard' );
  }
} );

// Render initial interactive example immediately
renderAnalysis();

// ============================================================
// RENDER DOC.MD USING MARKED + DOMPURIFY
// ============================================================
const docContent = document.getElementById( 'docContent' );
if ( docContent && docMarkdown ) {
  marked.setOptions( { gfm: true, breaks: false } );
  docContent.innerHTML = DOMPurify.sanitize( marked.parse( docMarkdown ) );

  docContent.querySelectorAll( 'pre' ).forEach( ( pre ) => {
    const copyBtn = document.createElement( 'button' );
    copyBtn.type = 'button';
    copyBtn.className = 'copy-code-btn';
    copyBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">content_copy</span> Copy';
    copyBtn.addEventListener( 'click', async () => {
      const codeEl = pre.querySelector( 'code' );
      const text = codeEl ? codeEl.innerText : pre.innerText;
      try {
        await navigator.clipboard.writeText( text );
        copyBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">check</span> Copied';
        showSnackbar( 'Code copied to clipboard' );
        setTimeout( () => {
          copyBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">content_copy</span> Copy';
        }, 1800 );
      } catch ( err ) {
        showSnackbar( 'Unable to access clipboard' );
      }
    } );
    pre.appendChild( copyBtn );
  } );
}
