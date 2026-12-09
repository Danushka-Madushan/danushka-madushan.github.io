const CACHE_PREFIX = 'readme_cache_';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export const parseRepoMeta = ( repoUrl ) => {
  const clean = String( repoUrl || '' ).replace( /^https?:\/\/github\.com\//i, '' ).replace( /\/+$/, '' );
  const parts = clean.split( '/' );
  if ( parts.length === 1 && parts[ 0 ] ) {
    return { owner: 'Danushka-Madushan', repo: parts[ 0 ] };
  }
  return {
    owner: parts[ 0 ] || 'Danushka-Madushan',
    repo: parts[ 1 ] || ''
  };
};

// Resolve relative image and link paths in Markdown.
export const resolveMarkdownRelativeUrls = ( markdown, repoUrl, branch = 'HEAD' ) => {
  const { owner, repo } = parseRepoMeta( repoUrl );
  const rawBase = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + branch;
  const blobBase = 'https://github.com/' + owner + '/' + repo + '/blob/' + branch;

  let out = markdown;

  // 1. Linked badge images with relative links: [![alt](img_url)](relative_path)
  out = out.replace( /\[\s*(!\[[^\]]*\]\([^)]+\))\s*\]\((?!https?:\/\/|mailto:|#|\/)([^)]+)\)/g, ( match, imgMd, path ) => {
    const clean = path.replace( /^\.\//, '' ).trim();
    const isAsset = /\.(png|jpe?g|gif|svg|webp|ico|mp4|webm|zip|tar|gz|pdf)$/i.test( clean );
    const target = isAsset ? rawBase + '/' + clean : blobBase + '/' + clean;
    return '[' + imgMd + '](' + target + ')';
  } );

  // 2. Markdown image: ![alt](path)
  out = out.replace( /!\[([^\]]*)\]\((?!https?:\/\/|data:|\/|#)([^)]+)\)/g, ( match, alt, path ) => {
    const clean = path.replace( /^\.\//, '' ).trim();
    return '![' + alt + '](' + rawBase + '/' + clean + ')';
  } );

  // 3. HTML img tag: <img src="path">
  out = out.replace( /<img([^>]+)src=["'](?!https?:\/\/|data:|\/|#)([^"']+)["']([^>]*)>/gi, ( match, before, src, after ) => {
    const clean = src.replace( /^\.\//, '' ).trim();
    return '<img' + before + 'src="' + rawBase + '/' + clean + '"' + after + '>';
  } );

  // 4. Markdown links: [text](path)
  out = out.replace( /\[([^\]]+)\]\((?!https?:\/\/|mailto:|#|\/)([^)]+)\)/g, ( match, text, path ) => {
    const clean = path.replace( /^\.\//, '' ).trim();
    const isAsset = /\.(png|jpe?g|gif|svg|webp|ico|mp4|webm|zip|tar|gz|pdf)$/i.test( clean );
    const target = isAsset ? rawBase + '/' + clean : blobBase + '/' + clean;
    return '[' + text + '](' + target + ')';
  } );

  return out;
};

// Create an injectable README service so its cache and network behavior can be
// tested without a browser. By default, browser fetch/sessionStorage are used.
export const createReadmeService = ( options = {} ) => {
  const fetchImpl = options.fetchImpl || ( ( ...args ) => globalThis.fetch( ...args ) );
  const now = options.now || ( () => Date.now() );
  const getStorage = () => {
    if ( Object.prototype.hasOwnProperty.call( options, 'storage' ) ) {
      return options.storage;
    }
    try {
      return globalThis.sessionStorage;
    } catch ( err ) {
      return null;
    }
  };

  const readReadmeCache = ( key ) => {
    try {
      const storage = getStorage();
      if ( !storage ) return null;
      const raw = storage.getItem( key );
      if ( !raw ) return null;
      const data = JSON.parse( raw );
      return Number.isFinite( data.time ) && typeof data.markdown === 'string' ? data : null;
    } catch ( err ) {
      return null;
    }
  };

  const writeReadmeCache = ( key, markdown ) => {
    try {
      const storage = getStorage();
      if ( !storage ) return;
      storage.setItem( key, JSON.stringify( { time: now(), markdown } ) );
    } catch ( err ) {
      // A cache write failure must not prevent the README from being displayed.
    }
  };

  // Fetch README from GitHub with branch-aware caching and stale-cache fallback.
  const fetchLiveReadme = async ( project, forceRefresh = false ) => {
    const { owner, repo } = parseRepoMeta( project.repo );
    const branch = project.branch || 'HEAD';
    // Include branch so switching project branches cannot reuse another branch's README.
    const cacheKey = CACHE_PREFIX + owner + '_' + repo + '_' + branch;
    const cached = readReadmeCache( cacheKey );

    if ( !forceRefresh && cached && now() - cached.time < CACHE_TTL ) {
      return cached.markdown;
    }

    const bust = forceRefresh ? '?_t=' + now() : '';
    const primaryUrl = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + branch + '/README.md' + bust;

    try {
      let res = await fetchImpl( primaryUrl );
      if ( !res.ok && ( branch === 'HEAD' || branch === 'main' ) ) {
        const altBranch = branch === 'main' ? 'master' : 'main';
        const altRes = await fetchImpl(
          'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + altBranch + '/README.md' + bust
        );
        if ( altRes.ok ) res = altRes;
      }

      if ( !res.ok ) {
        throw new Error( 'Could not load README.md (HTTP ' + res.status + '). Check repository visibility and README existence.' );
      }

      const markdown = await res.text();
      writeReadmeCache( cacheKey, markdown );
      return markdown;
    } catch ( err ) {
      // Keep the last successful README available during temporary network/API failures.
      if ( !forceRefresh && cached ) return cached.markdown;
      throw err;
    }
  };

  return { fetchLiveReadme };
};
