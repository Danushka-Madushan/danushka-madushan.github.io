import 'quill/dist/quill.snow.css';
import '../css/idea.css';
import Quill from 'quill';
import DOMPurify from 'dompurify';

/* ═══════════════════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════════════════ */
const STORE_CONFIG = 'ideavault_cfg';
const STORE_LOCAL = 'ideavault_data';
const STORE_SORT = 'ideavault_sort';

// Storage can be unavailable in restricted browser contexts; keep the app usable in memory.
const safeStorage = {
  get ( key ) {
    try { return window.localStorage.getItem( key ); } catch { return null; }
  },
  set ( key, value ) {
    try {
      window.localStorage.setItem( key, value );
      return true;
    } catch { return false; }
  },
  remove ( key ) {
    try {
      window.localStorage.removeItem( key );
      return true;
    } catch { return false; }
  },
};

/* ═══════════════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════════════ */
const S = {
  ideas: [],
  sha: null,      // GitHub file SHA for updates
  currentId: null,
  isEditing: false,
  isNew: false,
  mode: 'local',   // 'local' | 'github'
  config: null,
  query: '',
  sort: safeStorage.get( STORE_SORT ) || 'newest',
  syncing: false,
  lastSaved: null,
};

let quill = null;  // Quill instance (lazy-init)

/* ═══════════════════════════════════════════════════════
   UTILS
═══════════════════════════════════════════════════════ */
const uid = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : 'id-' + Date.now() + '-' + Math.random().toString( 36 ).slice( 2, 9 );

const fmtDate = ( iso ) => {
  if ( !iso ) return '';
  return new Date( iso ).toLocaleDateString( 'en-US', { month: 'short', day: 'numeric', year: 'numeric' } );
};

const fmtDateTime = ( iso ) => {
  if ( !iso ) return '';
  const d = new Date( iso );
  return d.toLocaleDateString( 'en-US', { month: 'short', day: 'numeric', year: 'numeric' } )
    + ' at ' + d.toLocaleTimeString( 'en-US', { hour: '2-digit', minute: '2-digit' } );
};

const sanitizeRichText = ( html ) => DOMPurify.sanitize( html || '' );

const stripHtml = ( html ) => {
  const el = document.createElement( 'div' );
  el.innerHTML = sanitizeRichText( html );
  return el.textContent || el.innerText || '';
};

const esc = ( s ) => String( s )
  .replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );

// Unicode-safe base64 encode/decode
const b64Enc = ( str ) => {
  const bytes = new TextEncoder().encode( str );
  let binary = '';
  bytes.forEach( b => binary += String.fromCharCode( b ) );
  return btoa( binary );
};

const b64Dec = ( str ) => {
  const clean = str.replace( /\n/g, '' );
  const binary = atob( clean );
  const bytes = new Uint8Array( binary.length );
  for ( let i = 0; i < binary.length; i++ ) bytes[ i ] = binary.charCodeAt( i );
  return new TextDecoder().decode( bytes );
};

const $ = ( id ) => document.getElementById( id );
const show = ( el, d = 'block' ) => {
  if ( el ) {
    el.classList.remove( 'hidden' );
    el.style.display = d;
  }
};

const hide = ( el ) => {
  if ( el ) {
    el.classList.add( 'hidden' );
  }
};
const showId = ( id, d = 'block' ) => show( $( id ), d );
const hideId = ( id ) => hide( $( id ) );

/* ═══════════════════════════════════════════════════════
   GITHUB API
═══════════════════════════════════════════════════════ */
const GH = {
  get headers () {
    return {
      'Authorization': `Bearer ${ S.config.token }`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    };
  },
  get fileUrl () {
    const c = S.config;
    return `https://api.github.com/repos/${ c.owner }/${ c.repo }/contents/${ c.file }`;
  },

  async getFile () {
    const res = await fetch( this.fileUrl + `?ref=${ S.config.branch }`, { headers: this.headers } );
    if ( res.status === 404 ) return null;
    if ( !res.ok ) throw new Error( ( await res.json().catch( () => ( {} ) ) ).message || `HTTP ${ res.status }` );
    return await res.json();
  },

  async putFile ( data, sha, message ) {
    const body = {
      message,
      content: b64Enc( JSON.stringify( data, null, 2 ) ),
      branch: S.config.branch,
    };
    if ( sha ) body.sha = sha;
    const res = await fetch( this.fileUrl, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify( body ),
    } );
    if ( !res.ok ) throw new Error( ( await res.json().catch( () => ( {} ) ) ).message || `HTTP ${ res.status }` );
    return await res.json();
  },

  async testRepo () {
    const res = await fetch(
      `https://api.github.com/repos/${ S.config.owner }/${ S.config.repo }`,
      { headers: this.headers }
    );
    if ( !res.ok ) throw new Error( ( await res.json().catch( () => ( {} ) ) ).message || `HTTP ${ res.status }` );
  },
};

/* ═══════════════════════════════════════════════════════
   PERSISTENCE
═══════════════════════════════════════════════════════ */
async function loadIdeas () {
  if ( S.mode === 'local' ) {
    try {
      const raw = safeStorage.get( STORE_LOCAL );
      S.ideas = raw ? ( JSON.parse( raw ).ideas || [] ) : [];
    } catch { S.ideas = []; }
    return;
  }

  setSyncStatus( 'syncing', 'Syncing…' );
  try {
    const file = await GH.getFile();
    if ( !file ) {
      S.ideas = [];
      S.sha = null;
    } else {
      const data = JSON.parse( b64Dec( file.content ) );
      S.ideas = data.ideas || [];
      S.sha = file.sha;
    }
    setSyncStatus( 'synced', 'Synced' );
    S.lastSaved = new Date();
    updateFooter();
  } catch ( err ) {
    setSyncStatus( 'error', 'Sync failed' );
    toast( 'Failed to load from GitHub: ' + err.message, 'error' );
    // Fallback to local cache
    const cached = safeStorage.get( STORE_LOCAL );
    if ( cached ) {
      try { S.ideas = JSON.parse( cached ).ideas || []; } catch { }
      toast( 'Showing cached data', 'info' );
    }
  }
}

async function saveIdeas ( commitMsg ) {
  const data = { version: '1.0', ideas: S.ideas };

  // Always attempt to write the local cache; GitHub sync can still work without browser storage.
  const cacheSaved = safeStorage.set( STORE_LOCAL, JSON.stringify( data ) );

  if ( S.mode === 'local' ) {
    if ( !cacheSaved ) toast( 'Browser storage is unavailable. Changes will remain only for this session.', 'info' );
    return;
  }

  setSyncStatus( 'syncing', 'Saving…' );
  try {
    const result = await GH.putFile( data, S.sha, commitMsg || `IdeaVault: update - ${ new Date().toISOString() }` );
    S.sha = result.content.sha;
    setSyncStatus( 'synced', 'Saved to GitHub' );
    S.lastSaved = new Date();
    updateFooter();
  } catch ( err ) {
    // 409 Conflict → refetch SHA and retry once
    if ( err.message.includes( '409' ) || err.message.toLowerCase().includes( 'conflict' ) ) {
      toast( 'File conflict detected - refreshing…', 'info' );
      try {
        const file = await GH.getFile();
        if ( file ) S.sha = file.sha;
        const result = await GH.putFile( data, S.sha, commitMsg || `IdeaVault: update - ${ new Date().toISOString() }` );
        S.sha = result.content.sha;
        setSyncStatus( 'synced', 'Saved to GitHub' );
        S.lastSaved = new Date();
        updateFooter();
        return;
      } catch { }
    }
    setSyncStatus( 'error', 'Save failed' );
    toast( 'Save failed: ' + err.message, 'error' );
    throw err;
  }
}

/* ═══════════════════════════════════════════════════════
   STATUS & TOAST
═══════════════════════════════════════════════════════ */
function setSyncStatus ( type, text ) {
  const el = $( 'sync-status' );
  const icon = $( 'sync-icon' );
  const txt = $( 'sync-text' );
  el.className = type;  // 'synced' | 'syncing' | 'error' | 'local'
  const icons = { synced: 'cloud_done', syncing: 'sync', error: 'cloud_off', local: 'cloud_off' };
  icon.textContent = icons[ type ] || 'cloud_off';
  if ( type === 'syncing' ) icon.parentElement.querySelector( '.material-icons-round' ).classList.add( 'spin-anim' );
  else icon.classList.remove( 'spin-anim' );
  txt.textContent = text;
}

function updateFooter () {
  // Footer note no longer displayed in Material 3 layout
  // Sync status is shown in drawer footer instead
}

function toast ( msg, type = 'info', ms = 3800 ) {
  const icons = { success: 'check_circle', error: 'error', info: 'info' };
  const el = document.createElement( 'div' );
  el.className = `toast toast-${ type }`;
  el.innerHTML = `<span class="material-icons-round">${ icons[ type ] || 'info' }</span><span>${ esc( msg ) }</span>`;
  $( 'toasts' ).appendChild( el );
  setTimeout( () => {
    el.classList.add( 'toast-out' );
    el.addEventListener( 'animationend', () => el.remove(), { once: true } );
  }, ms );
}

/* ═══════════════════════════════════════════════════════
   RENDER
═══════════════════════════════════════════════════════ */
function renderList () {
  const list = $( 'ideas-list' );
  const empty = $( 'list-empty' );
  const count = $( 'idea-count' );

  // Filter
  let ideas = [ ...S.ideas ];
  if ( S.query ) {
    const q = S.query.toLowerCase();
    ideas = ideas.filter( i =>
      i.title.toLowerCase().includes( q ) ||
      stripHtml( i.content ).toLowerCase().includes( q )
    );
  }

  // Sort
  const sorters = {
    newest: ( a, b ) => new Date( b.created_at ) - new Date( a.created_at ),
    oldest: ( a, b ) => new Date( a.created_at ) - new Date( b.created_at ),
    updated: ( a, b ) => new Date( b.updated_at ) - new Date( a.updated_at ),
    alpha: ( a, b ) => ( a.title || '' ).localeCompare( b.title || '' ),
  };
  ideas.sort( sorters[ S.sort ] || sorters.newest );

  count.textContent = `${ ideas.length } IDEA${ ideas.length !== 1 ? 'S' : '' }`;

  // Clear old cards
  list.querySelectorAll( '.idea-card' ).forEach( el => el.remove() );

  if ( ideas.length === 0 ) {
    show( empty );
    return;
  }
  hide( empty );

  ideas.forEach( idea => {
    const div = document.createElement( 'div' );
    div.className = 'idea-card' + ( idea.id === S.currentId ? ' active' : '' );
    div.dataset.id = idea.id;
    const preview = stripHtml( idea.content ).trim().slice( 0, 72 ) || 'No content yet';
    div.innerHTML = `
  <div class="card-title">${ esc( idea.title || 'Untitled' ) }</div>
  <div class="card-preview">${ esc( preview ) }</div>
  <div class="card-date">${ fmtDate( idea.updated_at || idea.created_at ) }</div>
`;
    div.addEventListener( 'click', () => openIdea( idea.id ) );
    list.appendChild( div );
  } );
}

/* ═══════════════════════════════════════════════════════
   IDEA OPEN / MODES
═══════════════════════════════════════════════════════ */
function openIdea ( id ) {
  const idea = S.ideas.find( i => i.id === id );
  if ( !idea ) return;
  S.currentId = id;
  S.isEditing = false;
  S.isNew = false;
  hide( $( 'empty-state' ) );
  show( $( 'idea-panel' ), 'flex' );
  $( 'idea-panel' ).style.flexDirection = 'column';
  toViewMode( idea );
  renderList();
}

function toViewMode ( idea ) {
  // Header
  show( $( 'view-title' ) );
  show( $( 'view-meta' ) );
  hide( $( 'title-input' ) );
  hideId( 'edit-hint' );
  // Content
  show( $( 'view-content' ) );
  hide( $( 'editor-wrap' ) );
  // Actions
  show( $( 'btn-edit' ), 'flex' );
  show( $( 'btn-delete' ), 'flex' );
  hide( $( 'btn-cancel' ) );
  hide( $( 'btn-save' ) );

  $( 'view-title' ).textContent = idea.title || 'Untitled';
  const created = `Created ${ fmtDateTime( idea.created_at ) }`;
  const edited = idea.updated_at && idea.updated_at !== idea.created_at
    ? ` · Edited ${ fmtDateTime( idea.updated_at ) }` : '';
  $( 'view-meta' ).textContent = created + edited;
  const safeContent = sanitizeRichText( idea.content );
  $( 'view-content' ).innerHTML = safeContent || '<p style="color:var(--fog)">No content.</p>';

  S.isEditing = false;
}

function toEditMode ( idea ) {
  // Header
  hide( $( 'view-title' ) );
  hide( $( 'view-meta' ) );
  show( $( 'title-input' ) );
  show( $( 'edit-hint' ) );
  // Content
  hide( $( 'view-content' ) );
  show( $( 'editor-wrap' ) );
  // Actions
  hide( $( 'btn-edit' ) );
  hide( $( 'btn-delete' ) );
  show( $( 'btn-cancel' ), 'flex' );
  show( $( 'btn-save' ), 'flex' );

  $( 'title-input' ).value = idea ? idea.title : '';

  // Init Quill on first use
  if ( !quill ) initQuill();

  // Set editor content
  requestAnimationFrame( () => {
    const html = sanitizeRichText( idea && idea.content ? idea.content : '' );
    if ( html ) {
      const delta = quill.clipboard.convert( { html } );
      quill.setContents( delta, 'silent' );
    } else {
      quill.setContents( [], 'silent' );
    }
    $( 'title-input' ).focus();
  } );

  S.isEditing = true;
}

function initQuill () {
  const toolbar = [
    [ { header: [ 1, 2, 3, false ] } ],
    [ 'bold', 'italic', 'underline', 'strike' ],
    [ { color: [] }, { background: [] } ],
    [ { list: 'ordered' }, { list: 'bullet' }, { list: 'check' } ],
    [ { indent: '-1' }, { indent: '+1' } ],
    [ 'blockquote', 'code-block' ],
    [ 'link' ],
    [ 'clean' ],
  ];
  quill = new Quill( '#editor-container', {
    theme: 'snow',
    placeholder: 'Describe your idea - goals, tech stack, inspiration…',
    modules: { toolbar },
  } );
}

function showEmptyState () {
  show( $( 'empty-state' ), 'flex' );
  $( 'empty-state' ).style.flexDirection = 'column';
  hide( $( 'idea-panel' ) );
  S.currentId = null;
  renderList();
}

/* ═══════════════════════════════════════════════════════
   CRUD
═══════════════════════════════════════════════════════ */
function startNew () {
  S.isNew = true;
  S.currentId = null;
  S.isEditing = true;
  hide( $( 'empty-state' ) );
  show( $( 'idea-panel' ), 'flex' );
  $( 'idea-panel' ).style.flexDirection = 'column';
  toEditMode( null );
  renderList();
}

async function saveCurrent () {
  const title = $( 'title-input' ).value.trim();
  const content = quill ? ( quill.getSemanticHTML ? quill.getSemanticHTML() : quill.root.innerHTML ) : '';

  if ( !title ) {
    toast( 'Please enter a title for your idea', 'error' );
    $( 'title-input' ).focus();
    return;
  }

  const btn = $( 'btn-save' );
  btn.disabled = true;
  btn.innerHTML = '<span class="material-icons-round spin-anim">sync</span> Saving…';

  const now = new Date().toISOString();

  try {
    let savedIdea;
    if ( S.isNew ) {
      savedIdea = { id: uid(), title, content, created_at: now, updated_at: now };
      S.ideas.unshift( savedIdea );
      S.currentId = savedIdea.id;
      await saveIdeas( `Add idea: "${ title }"` );
      toast( 'Idea created and saved!', 'success' );
    } else {
      const idx = S.ideas.findIndex( i => i.id === S.currentId );
      if ( idx < 0 ) throw new Error( 'Idea not found' );
      S.ideas[ idx ] = { ...S.ideas[ idx ], title, content, updated_at: now };
      savedIdea = S.ideas[ idx ];
      await saveIdeas( `Update idea: "${ title }"` );
      toast( 'Idea saved!', 'success' );
    }
    S.isNew = false;
    toViewMode( savedIdea );
    renderList();
  } catch ( err ) {
    // Error already toasted in saveIdeas; just re-enable button
    console.error( 'Save error:', err );
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="material-icons-round">save</span> Save';
  }
}

function cancelEdit () {
  if ( S.isNew ) {
    if ( S.ideas.length > 0 ) openIdea( S.ideas[ 0 ].id );
    else showEmptyState();
  } else {
    const idea = S.ideas.find( i => i.id === S.currentId );
    if ( idea ) toViewMode( idea );
  }
}

async function deleteIdea () {
  const idea = S.ideas.find( i => i.id === S.currentId );
  if ( !idea ) return;

  const btn = $( 'btn-delete-confirm' );
  btn.disabled = true;
  btn.innerHTML = '<span class="material-icons-round spin-anim">sync</span> Deleting…';

  try {
    S.ideas = S.ideas.filter( i => i.id !== S.currentId );
    await saveIdeas( `Delete idea: "${ idea.title }"` );
    closeDeleteModal();
    toast( 'Idea deleted', 'success' );
    if ( S.ideas.length > 0 ) openIdea( S.ideas[ 0 ].id );
    else showEmptyState();
  } catch ( err ) {
    console.error( 'Delete error:', err );
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="material-icons-round">delete_forever</span> Delete Idea';
  }
}

/* ═══════════════════════════════════════════════════════
   MODALS
═══════════════════════════════════════════════════════ */
function openDeleteModal () {
  const idea = S.ideas.find( i => i.id === S.currentId );
  if ( !idea ) return;
  $( 'delete-idea-name' ).textContent = idea.title || 'Untitled';
  $( 'delete-sub' ).textContent = S.mode === 'github'
    ? 'This will be committed as a deletion to your repository.'
    : 'This action cannot be undone.';
  show( $( 'delete-overlay' ), 'flex' );
}
function closeDeleteModal () {
  hide( $( 'delete-overlay' ) );
}

function openSetupModal () {
  const c = S.config;
  if ( c ) {
    $( 'cfg-owner' ).value = c.owner || '';
    $( 'cfg-repo' ).value = c.repo || '';
    $( 'cfg-branch' ).value = c.branch || 'main';
    $( 'cfg-file' ).value = c.file || 'data/ideas.json';
    $( 'cfg-token' ).value = c.token || '';
  } else {
    // Auto-detect from GitHub Pages hostname
    const host = location.hostname;
    if ( host.endsWith( '.github.io' ) ) {
      $( 'cfg-owner' ).value = host.replace( '.github.io', '' );
      const match = location.pathname.match( /^\/([^/]+)/ );
      if ( match && match[ 1 ] ) $( 'cfg-repo' ).value = match[ 1 ];
    }
  }
  hideId( 'setup-err' );
  show( $( 'setup-overlay' ), 'flex' );
}
function closeSetupModal () {
  hide( $( 'setup-overlay' ) );
}

/* ═══════════════════════════════════════════════════════
   SETUP / CONNECT
═══════════════════════════════════════════════════════ */
async function connectGitHub () {
  const owner = $( 'cfg-owner' ).value.trim();
  const repo = $( 'cfg-repo' ).value.trim();
  const branch = $( 'cfg-branch' ).value.trim() || 'main';
  const file = $( 'cfg-file' ).value.trim() || 'data/ideas.json';
  const token = $( 'cfg-token' ).value.trim();

  if ( !owner || !repo || !token ) {
    showSetupErr( 'Please fill in username, repository name, and PAT.' );
    return;
  }

  S.config = { owner, repo, branch, file, token };

  const btn = $( 'btn-connect' );
  btn.disabled = true;
  btn.innerHTML = '<span class="material-icons-round spin-anim">sync</span> Connecting…';

  try {
    await GH.testRepo();
    const configSaved = safeStorage.set( STORE_CONFIG, JSON.stringify( S.config ) );
    S.mode = 'github';
    closeSetupModal();
    await loadIdeas();
    renderList();
    if ( S.ideas.length > 0 ) openIdea( S.ideas[ 0 ].id );
    else showEmptyState();
    toast( 'Connected to GitHub!', 'success' );
    if ( !configSaved ) toast( 'Connection is active for this session only because browser storage is unavailable.', 'info' );
  } catch ( err ) {
    showSetupErr( 'Connection failed: ' + err.message );
    S.config = null;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="material-icons-round">link</span> Connect Repository';
  }
}

function showSetupErr ( msg ) {
  $( 'setup-err-msg' ).textContent = msg;
  show( $( 'setup-err' ) );
}

function useLocal () {
  S.mode = 'local';
  S.config = null;
  safeStorage.remove( STORE_CONFIG );
  closeSetupModal();
  loadIdeas().then( () => {
    renderList();
    if ( S.ideas.length > 0 ) openIdea( S.ideas[ 0 ].id );
    else showEmptyState();
  } );
  setSyncStatus( 'local', 'Local only' );
  updateFooter();
  toast( 'Local mode - ideas saved in this browser', 'info' );
}

/* ═══════════════════════════════════════════════════════
   EVENTS
═══════════════════════════════════════════════════════ */
function bindEvents () {
  // New idea
  $( 'btn-new' ).addEventListener( 'click', startNew );
  $( 'btn-empty-new' ).addEventListener( 'click', startNew );

  // Save / Cancel
  $( 'btn-save' ).addEventListener( 'click', saveCurrent );
  $( 'btn-cancel' ).addEventListener( 'click', cancelEdit );

  // Edit / Delete
  $( 'btn-edit' ).addEventListener( 'click', () => {
    const idea = S.ideas.find( i => i.id === S.currentId );
    if ( idea ) toEditMode( idea );
  } );
  $( 'btn-delete' ).addEventListener( 'click', openDeleteModal );

  // Delete modal
  $( 'btn-delete-confirm' ).addEventListener( 'click', deleteIdea );
  $( 'btn-delete-cancel' ).addEventListener( 'click', closeDeleteModal );
  $( 'delete-overlay' ).addEventListener( 'click', e => { if ( e.target === e.currentTarget ) closeDeleteModal(); } );

  // Settings / Setup
  $( 'btn-settings' ).addEventListener( 'click', openSetupModal );
  $( 'btn-connect' ).addEventListener( 'click', connectGitHub );
  $( 'btn-use-local' ).addEventListener( 'click', useLocal );
  $( 'setup-overlay' ).addEventListener( 'click', e => { if ( e.target === e.currentTarget ) closeSetupModal(); } );

  // Sync
  $( 'btn-sync' ).addEventListener( 'click', async () => {
    if ( S.mode !== 'github' ) { openSetupModal(); return; }
    await loadIdeas();
    renderList();
    if ( S.currentId ) {
      const idea = S.ideas.find( i => i.id === S.currentId );
      if ( idea ) openIdea( idea.id ); else showEmptyState();
    }
    toast( 'Synced with GitHub', 'success' );
  } );

  // Search
  $( 'search' ).addEventListener( 'input', e => {
    S.query = e.target.value;
    renderList();
  } );

  // Sort
  $( 'sort' ).addEventListener( 'change', e => {
    S.sort = e.target.value;
    safeStorage.set( STORE_SORT, S.sort );
    renderList();
  } );

  // Keyboard shortcuts
  document.addEventListener( 'keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    if ( mod && e.key === 's' && S.isEditing ) { e.preventDefault(); saveCurrent(); }
    if ( mod && e.key === 'n' && !S.isEditing ) { e.preventDefault(); startNew(); }
    if ( e.key === 'Escape' ) {
      if ( $( 'delete-overlay' ).style.display !== 'none' ) closeDeleteModal();
      else if ( $( 'setup-overlay' ).style.display !== 'none' ) closeSetupModal();
      else if ( S.isEditing ) cancelEdit();
    }
  } );

  // Enter in title input moves focus to editor
  $( 'title-input' ).addEventListener( 'keydown', e => {
    if ( e.key === 'Enter' ) {
      e.preventDefault();
      if ( quill ) quill.focus();
    }
  } );
}

/* ═══════════════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════════════ */
async function init () {
  $( 'sort' ).value = S.sort;

  const savedCfg = safeStorage.get( STORE_CONFIG );
  const hasLocal = !!safeStorage.get( STORE_LOCAL );

  bindEvents();

  if ( savedCfg ) {
    try {
      S.config = JSON.parse( savedCfg );
      S.mode = 'github';
      await loadIdeas();
    } catch ( err ) {
      console.error( 'Init error:', err );
      S.mode = 'local';
      await loadIdeas();
    }
  } else {
    S.mode = 'local';
    await loadIdeas();
  }

  // Show app
  hide( $( 'loading' ) );
  show( $( 'app' ), 'flex' );

  // Render list and select first or show empty
  renderList();
  if ( S.ideas.length > 0 ) openIdea( S.ideas[ 0 ].id );
  else showEmptyState();

  // Show setup modal if no GitHub config and no local data
  if ( !savedCfg && !hasLocal ) {
    openSetupModal();
  }

  if ( S.mode === 'local' && !savedCfg ) {
    setSyncStatus( 'local', 'Local only' );
    updateFooter();
  }
}

init();
