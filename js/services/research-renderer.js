import { escapeHtml, safeLinkUrl } from '../utils/security.js';

export const createResearchCardMarkup = ( topic, baseUrl = globalThis.location?.origin || 'https://localhost' ) => {
  const icon = escapeHtml( topic.icon || 'science' );
  const topicUrl = safeLinkUrl( topic.url || `/code-view/${ topic.id }/`, baseUrl ) || '#';
  const docUrl = topic.doc ? safeLinkUrl( topic.doc, baseUrl ) : null;
  const tagsHtml = ( Array.isArray( topic.tags ) ? topic.tags : [] )
    .slice( 0, 4 )
    .map( tag => `<span class="project-tag">${ escapeHtml( tag ) }</span>` )
    .join( '' );
  const date = escapeHtml( topic.date || '2026' );
  const eyebrow = escapeHtml( topic.eyebrow || 'Code View' );
  const title = escapeHtml( topic.title || 'Untitled topic' );
  const summary = escapeHtml( topic.summary || '' );

  return {
    topicUrl,
    html: `
      <div class="research-card-main">
        <div class="research-meta-row">
          <div class="project-icon-box">
            <span class="material-symbols-outlined">${ icon }</span>
          </div>
          <div class="project-badges">
            <span class="project-badge featured">Interactive</span>
            <span class="project-badge">${ date }</span>
          </div>
        </div>
        <div class="research-eyebrow">${ eyebrow }</div>
        <h3 class="research-title">${ title }</h3>
        <p class="research-desc">${ summary }</p>
        <div class="project-tags">${ tagsHtml }</div>
        <div class="research-actions">
          <a class="btn btn-filled state-layer" href="${ escapeHtml( topicUrl ) }">
            <span class="material-symbols-outlined">terminal</span> Open Topic
          </a>
          ${ docUrl ? `<a class="btn btn-outlined state-layer" href="${ escapeHtml( docUrl ) }" target="_blank" rel="noopener noreferrer">doc.md <span class="material-symbols-outlined">arrow_outward</span></a>` : '' }
        </div>
      </div>
      <div class="research-preview" aria-hidden="true">
        <div class="research-preview-label">Live Example · 79927398713</div>
        <div class="research-mini-digits">
          <span class="research-mini-digit">7</span>
          <span class="research-mini-digit is-doubled">9</span>
          <span class="research-mini-digit">9</span>
          <span class="research-mini-digit is-doubled">2</span>
          <span class="research-mini-digit">7</span>
          <span class="research-mini-digit is-doubled">3</span>
          <span class="research-mini-digit">9</span>
          <span class="research-mini-digit is-doubled">8</span>
          <span class="research-mini-digit">7</span>
          <span class="research-mini-digit is-doubled">1</span>
          <span class="research-mini-digit is-check">3</span>
        </div>
        <div class="research-preview-eq">42 (kept) + 28 (×2) = <strong>70 mod 10 == 0</strong></div>
      </div>
    `
  };
};

export const renderResearchTopics = ( topics, { grid, windowRef = window } = {} ) => {
  if ( !grid ) return;
  grid.innerHTML = '';

  topics.forEach( topic => {
    const card = document.createElement( 'article' );
    card.className = 'research-card rv in';
    const { html, topicUrl } = createResearchCardMarkup( topic, windowRef.location.origin );
    card.innerHTML = html;
    card.addEventListener( 'click', event => {
      if ( event.target.closest( 'a' ) || event.target.closest( 'button' ) ) return;
      windowRef.location.href = topicUrl;
    } );
    grid.appendChild( card );
  } );
};