const DEFAULT_SNIPPET_DESCRIPTION = 'Repository documentation and features.';
const MAX_DESCRIPTION_LENGTH = 140;

/**
 * Pulls a display title and a short description out of README markdown for the
 * project-configuration helper.
 *
 * The rules are intentionally identical to the original inline implementation:
 *  - While the title is still the repository name (or empty), look for the
 *    first "# Heading" line and strip any HTML tags from it.
 *  - Once a different title has been found, the first plain text line becomes
 *    the description. Headings, HTML lines, badge lines, code fences, and blank
 *    lines are skipped; HTML tags and Markdown link syntax are stripped; the
 *    result is truncated to 140 characters.
 *
 * @param {string} raw - README markdown
 * @param {string} repo - repository name, used as the initial title
 * @returns {{ title: string, description: string }}
 */
export const extractReadmeSummary = ( raw, repo ) => {
  let title = repo;
  let description = '';
  const lines = String( raw ?? '' ).split( '\n' );
  for ( const line of lines ) {
    const t = line.trim();
    if ( !title || title === repo ) {
      if ( /^#\s+(.+)$/.test( t ) ) {
        title = t.replace( /^#\s+/, '' ).replace( /<[^>]+>/g, '' ).trim();
      }
    } else if ( !description && t && !t.startsWith( '#' ) && !t.startsWith( '<' ) && !t.startsWith( '[![' ) && !t.startsWith( '```' ) ) {
      description = t.replace( /<[^>]+>/g, '' ).replace( /\[([^\]]+)\]\([^)]+\)/g, '$1' ).trim().slice( 0, MAX_DESCRIPTION_LENGTH );
    }
  }
  return { title, description };
};

/**
 * Builds the project object shown in the configuration helper, ready to paste
 * into data/projects.json.
 */
export const createProjectSnippet = ( { owner, repo, title, description } ) => ( {
  id: repo,
  repo: `https://github.com/${ owner }/${ repo }`,
  title: title || repo,
  description: description || DEFAULT_SNIPPET_DESCRIPTION,
  tags: [ 'Open Source' ],
  branch: 'main',
  featured: false,
  links: { github: `https://github.com/${ owner }/${ repo }` }
} );

/** Text placed in the helper's textarea for a generated snippet. */
export const formatSnippetForConfig = ( snippet ) =>
  `// Paste this project object into data/projects.json:\n${ JSON.stringify( snippet, null, 2 ) }`;

/** Text placed in the helper's textarea for the full catalog. */
export const formatCatalogForConfig = ( projects ) =>
  JSON.stringify( { version: '1.0', projects }, null, 2 );
