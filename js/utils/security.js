/**
 * Small output-safety helpers for values originating outside the HTML template.
 * Keep URL handling explicit: internal links may use the current origin, while
 * external links must use HTTPS.
 */
export const escapeHtml = ( value ) => String( value ?? '' )
  .replace( /&/g, '&amp;' )
  .replace( /</g, '&lt;' )
  .replace( />/g, '&gt;' )
  .replace( /"/g, '&quot;' )
  .replace( /'/g, '&#39;' );

export const safeLinkUrl = ( value, baseUrl ) => {
  if ( typeof value !== 'string' || !value.trim() ) return null;

  const isHttpsUrl = /^https:\/\//i.test( value );
  const isRootRelativePath = value.startsWith( '/' ) && !value.startsWith( '//' );
  if ( !isHttpsUrl && !isRootRelativePath ) return null;

  try {
    const base = new URL( baseUrl );
    const url = new URL( value, base );
    if ( url.protocol !== 'https:' && url.origin !== base.origin ) return null;
    return url.href;
  } catch {
    return null;
  }
};
