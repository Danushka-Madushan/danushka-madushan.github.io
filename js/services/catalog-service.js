/**
 * Resolves a catalog (projects, research topics, ...) from an already-started
 * fetch, falling back to bundled defaults whenever the network copy is not
 * usable.
 *
 * The caller starts the fetch itself (so it begins as early as possible) and
 * passes the resulting promise here. The fallback is returned when:
 *  - the fetch failed or resolved to a falsy value (offline, file://)
 *  - the response is not ok
 *  - the body is not valid JSON
 *  - the expected key is missing, not an array, or an empty array
 *
 * This function never throws.
 *
 * @param {Promise<Response|null>} responsePromise
 * @param {string} key - property of the JSON body that holds the entries
 * @param {Array} fallback - entries to use when the network copy is unusable
 * @returns {Promise<Array>}
 */
export const resolveCatalogEntries = async ( responsePromise, key, fallback ) => {
  try {
    const res = await responsePromise;
    if ( res && res.ok ) {
      const data = await res.json();
      const entries = data?.[ key ];
      if ( Array.isArray( entries ) && entries.length > 0 ) return entries;
    }
  } catch ( err ) {
    // Offline, file:// protocol, or malformed JSON: use the bundled fallback.
  }
  return fallback;
};
