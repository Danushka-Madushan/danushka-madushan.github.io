import { escapeHtml, safeLinkUrl } from '../utils/security.js';

export const getIconForProject = ( project ) => {
  const tags = ( project.tags || [] ).join( ' ' ).toLowerCase();
  if ( tags.includes( 'c++' ) || tags.includes( 'game' ) ) return 'code';
  if ( tags.includes( 'iot' ) || tags.includes( 'hardware' ) || tags.includes( 'arduino' ) || tags.includes( 'esp32' ) ) return 'sensors';
  if ( tags.includes( 'cloud' ) || tags.includes( 'deno' ) || tags.includes( 'worker' ) ) return 'cloud_sync';
  if ( tags.includes( 'extension' ) ) return 'extension';
  if ( tags.includes( 'react' ) || tags.includes( 'typescript' ) ) return 'terminal';
  if ( tags.includes( 'kotlin' ) || tags.includes( 'android' ) ) return 'phone_android';
  return 'folder_code';
};

export const matchesProjectFilter = ( project, filter = 'all' ) => {
  if ( filter === 'all' ) return true;
  if ( filter === 'featured' ) return !!project.featured;
  const tags = ( project.tags || [] ).join( ' ' ).toLowerCase();
  if ( filter === 'cpp' ) return tags.includes( 'c++' ) || tags.includes( 'game' );
  if ( filter === 'ts' ) return tags.includes( 'typescript' ) || tags.includes( 'react' ) || tags.includes( 'javascript' );
  if ( filter === 'iot' ) return tags.includes( 'iot' ) || tags.includes( 'hardware' ) || tags.includes( 'arduino' ) || tags.includes( 'esp32' );
  if ( filter === 'cloud' ) return tags.includes( 'cloud' ) || tags.includes( 'deno' ) || tags.includes( 'worker' ) || tags.includes( 'automation' ) || tags.includes( 'cli' );
  return true;
};

export const PROJECT_FILTER_KEYS = [ 'all', 'featured', 'cpp', 'ts', 'iot', 'cloud' ];

/**
 * Counts projects per filter chip using matchesProjectFilter, so the badge
 * counts can never drift from what the grid actually shows for each filter.
 */
export const countProjectsByFilter = ( projects ) => {
  const list = Array.isArray( projects ) ? projects : [];
  return Object.fromEntries(
    PROJECT_FILTER_KEYS.map( key => [ key, list.filter( p => matchesProjectFilter( p, key ) ).length ] )
  );
};

export const createProjectCardMarkup = ( project, baseUrl = globalThis.location?.origin || 'https://localhost' ) => {
  const icon = getIconForProject( project );
  const projectId = project.id || project.repo || 'project';
  const branch = escapeHtml( project.branch || 'HEAD' );
  const repoUrl = safeLinkUrl( project.links?.github || project.repo, baseUrl ) || '#';

  let badgesHtml = '';
  if ( project.featured ) badgesHtml += '<span class="project-badge featured">Featured</span>';
  if ( project.stars ) badgesHtml += `<span class="project-badge stars"><span class="material-symbols-outlined">star</span> ${ escapeHtml( project.stars ) }</span>`;
  badgesHtml += `<span class="project-badge">${ branch }</span>`;

  const tagsHtml = ( Array.isArray( project.tags ) ? project.tags : [] )
    .slice( 0, 4 )
    .map( tag => `<span class="project-tag">${ escapeHtml( tag ) }</span>` )
    .join( '' );

  const title = escapeHtml( project.title || project.id || 'Project' );
  const description = escapeHtml( project.description || 'Live GitHub project repository with documentation.' );
  const projectIdAttribute = escapeHtml( projectId );

  return `
    <div>
      <div class="project-card-top">
        <div class="project-icon-box">
          <span class="material-symbols-outlined">${ icon }</span>
        </div>
        <div class="project-badges">
          ${ badgesHtml }
        </div>
      </div>
      <h3 class="project-title">${ title }</h3>
      <p class="project-desc">${ description }</p>
      <div class="project-tags">
        ${ tagsHtml }
      </div>
    </div>
    <div class="project-actions">
      <button class="btn btn-filled state-layer btn-view-readme" data-id="${ projectIdAttribute }">
        <span class="material-symbols-outlined">description</span> View README
      </button>
      <a class="btn btn-outlined state-layer" href="${ escapeHtml( repoUrl ) }" target="_blank" rel="noopener noreferrer" title="Open repository in GitHub">
        Repo <span class="material-symbols-outlined">arrow_outward</span>
      </a>
    </div>
  `;
};