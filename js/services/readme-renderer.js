import { escapeHtml } from '../utils/security.js';
import { resolveMarkdownRelativeUrls } from './readme-service.js';

const defaultLoadDeps = () => Promise.all( [ import( 'marked' ), import( 'dompurify' ) ] )
  .then( ( [ { marked }, purifyMod ] ) => ( {
    marked,
    DOMPurify: purifyMod.default || purifyMod
  } ) );

/**
 * Creates the README markdown renderer used by the project dialog.
 *
 * `marked` and `DOMPurify` are loaded lazily on first use and the loading
 * promise is cached. If loading fails the cache is cleared so the next call
 * retries. If loading, parsing, or sanitizing fails, the (URL-resolved)
 * markdown is shown as escaped plain text instead of failing the dialog.
 *
 * @param {{ loadDeps?: () => Promise<{ marked: object, DOMPurify: object }> }} [options]
 * @returns {( rawMd: string, repoUrl: string, branch: string ) => Promise<string>}
 */
export const createMarkdownRenderer = ( { loadDeps = defaultLoadDeps } = {} ) => {
  let depsPromise = null;
  const getDeps = () => {
    if ( !depsPromise ) {
      depsPromise = Promise.resolve( loadDeps() ).catch( ( err ) => {
        depsPromise = null;
        throw err;
      } );
    }
    return depsPromise;
  };

  return async ( rawMd, repoUrl, branch ) => {
    const resolved = resolveMarkdownRelativeUrls( rawMd, repoUrl, branch );
    try {
      const { marked, DOMPurify } = await getDeps();
      marked.setOptions( {
        gfm: true,
        breaks: false
      } );
      const parsed = marked.parse( resolved );
      return DOMPurify.sanitize( parsed, {
        ADD_ATTR: [ 'target', 'rel', 'align' ]
      } );
    } catch ( err ) {
      return '<pre style="white-space:pre-wrap; font-family:var(--f-mono);">' +
        resolved.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ) + '</pre>';
    }
  };
};

/** Placeholder shown in the project dialog while the README loads. */
export const README_SKELETON_MARKUP = `
    <div class="md-skeleton">
      <div class="md-skeleton-line md-skeleton-title"></div>
      <div class="md-skeleton-line" style="width: 85%;"></div>
      <div class="md-skeleton-line" style="width: 92%;"></div>
      <div class="md-skeleton-line" style="width: 70%;"></div>
      <div class="md-skeleton-line" style="height: 120px; border-radius: 12px; margin-top: 14px;"></div>
    </div>
  `;

/**
 * Error state for a README that could not be loaded. The message is escaped
 * because it can originate from a network or HTTP error. The retry button keeps
 * the id the dialog controller binds to.
 */
export const createReadmeErrorMarkup = ( message ) => `
      <div style="padding: 40px 20px; text-align: center;">
        <span class="material-symbols-outlined" style="font-size: 48px; color: var(--md-outline); margin-bottom: 12px;">cloud_off</span>
        <h4 style="font-family: var(--f-display); font-size: 18px; margin-bottom: 8px;">Unable to load README from GitHub</h4>
        <p style="color: var(--md-on-surface-variant); font-size: 14px; max-width: 440px; margin: 0 auto 20px;">
          ${ escapeHtml( message || 'An unexpected error occurred.' ) }
        </p>
        <button class="btn btn-filled state-layer" id="btnRetryReadme">
          <span class="material-symbols-outlined">refresh</span> Retry
        </button>
      </div>
    `;
