import { safeLinkUrl } from './utils/security.js';
import { createReadmeService, parseRepoMeta } from './services/readme-service.js';
import { createMarkdownRenderer, createReadmeErrorMarkup, README_SKELETON_MARKUP } from './services/readme-renderer.js';
import { createProjectSnippet, extractReadmeSummary, formatCatalogForConfig, formatSnippetForConfig } from './services/config-helper.js';
import { resolveCatalogEntries } from './services/catalog-service.js';
import { countProjectsByFilter, createProjectCardMarkup, matchesProjectFilter } from './services/project-renderer.js';
import { renderResearchTopics } from './services/research-renderer.js';

// Start catalog metadata fetches immediately rather than waiting for DOM/observer wiring
const projectsFetchPromise = fetch( 'data/projects.json' ).catch( () => null );
const researchFetchPromise = fetch( 'data/research.json' ).catch( () => null );

// App bar elevation, FAB visibility & top scrollspy reset (rAF-coalesced)
const appBar = document.getElementById( 'appBar' );
const fab = document.getElementById( 'fab' );
const navLinks = [ ...document.querySelectorAll( '.nav .nav-link[href^="#"]' ) ];
let scrollRafPending = true;
let lastScrolled = null;
let lastFabVisible = null;
let wasBelowHeroTop = false;

const applyScrollState = () => {
  scrollRafPending = false;
  const y = window.scrollY;
  const scrolled = y > 8;
  if ( scrolled !== lastScrolled ) {
    lastScrolled = scrolled;
    appBar.classList.toggle( 'is-scrolled', scrolled );
  }
  const fabVisible = y > 480;
  if ( fabVisible !== lastFabVisible ) {
    lastFabVisible = fabVisible;
    fab.classList.toggle( 'visible', fabVisible );
  }
  if ( y < 240 ) {
    if ( wasBelowHeroTop ) {
      wasBelowHeroTop = false;
      navLinks.forEach( l => l.classList.remove( 'active' ) );
    }
  } else {
    wasBelowHeroTop = true;
  }
};

window.addEventListener( 'scroll', () => {
  if ( !scrollRafPending ) {
    scrollRafPending = true;
    requestAnimationFrame( applyScrollState );
  }
}, { passive: true } );
requestAnimationFrame( applyScrollState );

// Pause hero ambient animations when offscreen or tab is hidden
const heroSection = document.querySelector( '.hero' );
if ( heroSection ) {
  let heroInView = true;
  const syncHeroAnimState = () => {
    heroSection.classList.toggle( 'is-paused', document.hidden || !heroInView );
  };
  if ( 'IntersectionObserver' in window ) {
    const heroVisObs = new IntersectionObserver( ( entries ) => {
      heroInView = entries[ 0 ]?.isIntersecting ?? true;
      syncHeroAnimState();
    }, { threshold: 0.01 } );
    heroVisObs.observe( heroSection );
  }
  document.addEventListener( 'visibilitychange', syncHeroAnimState );
}

// Back to top
fab.addEventListener( 'click', () => window.scrollTo( { top: 0, behavior: 'smooth' } ) );

// Mobile menu
const menuToggle = document.getElementById( 'menuToggle' );
const menuIcon = document.getElementById( 'menuIcon' );
const mobileMenu = document.getElementById( 'mobileMenu' );
const closeMenu = () => {
  mobileMenu.classList.remove( 'open' );
  menuToggle.setAttribute( 'aria-expanded', 'false' );
  menuIcon.textContent = 'menu';
};
menuToggle.addEventListener( 'click', () => {
  const open = mobileMenu.classList.toggle( 'open' );
  menuToggle.setAttribute( 'aria-expanded', String( open ) );
  menuIcon.textContent = open ? 'close' : 'menu';
} );
mobileMenu.querySelectorAll( 'a' ).forEach( a => a.addEventListener( 'click', closeMenu ) );
document.addEventListener( 'click', ( e ) => {
  if ( !mobileMenu.contains( e.target ) && !menuToggle.contains( e.target ) ) closeMenu();
} );

// Scroll reveal
const obs = new IntersectionObserver( ( entries ) => {
  entries.forEach( ( entry, i ) => {
    if ( entry.isIntersecting ) {
      setTimeout( () => entry.target.classList.add( 'in' ), i * 60 );
      obs.unobserve( entry.target );
    }
  } );
}, { threshold: 0.1 } );
document.querySelectorAll( '.rv' ).forEach( el => obs.observe( el ) );

// Material 3 Snackbar feedback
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
  snackbarTimer = setTimeout( () => snackbarEl.classList.remove( 'visible' ), 2600 );
};

// Shared clipboard helper with button state + snackbar feedback
const copyWithFeedback = async ( text, buttonEl, snackbarMsg ) => {
  try {
    await navigator.clipboard.writeText( text );
  } catch ( err ) {
    showSnackbar( 'Unable to access clipboard' );
    return;
  }
  if ( buttonEl ) {
    if ( !buttonEl.dataset.origHtml ) buttonEl.dataset.origHtml = buttonEl.innerHTML;
    buttonEl.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">check</span> Copied';
    clearTimeout( Number( buttonEl.dataset.copyTimer ) );
    buttonEl.dataset.copyTimer = String( setTimeout( () => {
      buttonEl.innerHTML = buttonEl.dataset.origHtml;
    }, 2000 ) );
  }
  if ( snackbarMsg ) showSnackbar( snackbarMsg );
};

// Hero GitHub avatar fallback: reveal underlying SVG core node if offline or already failed
const heroAvatarImg = document.getElementById( 'heroAvatarImg' );
const heroAvatarFrame = document.getElementById( 'heroAvatarFrame' );
if ( heroAvatarImg && heroAvatarFrame ) {
  const hideBrokenAvatar = () => { heroAvatarFrame.style.display = 'none'; };
  if ( heroAvatarImg.complete && heroAvatarImg.naturalWidth === 0 ) {
    hideBrokenAvatar();
  } else {
    heroAvatarImg.addEventListener( 'error', hideBrokenAvatar, { once: true } );
  }
}

// Interactive About Code / API Endpoint Switcher
const codeTabs = [ ...document.querySelectorAll( '.code-tab' ) ];
const codePanelTs = document.getElementById( 'codePanelTs' );
const codePanelApi = document.getElementById( 'codePanelApi' );
const codeStatusPill = document.getElementById( 'codeStatusPill' );
const btnCopyProfileCode = document.getElementById( 'btnCopyProfileCode' );

if ( codeTabs.length && codePanelTs && codePanelApi ) {
  const activateCodeTab = ( tab ) => {
    const isApi = tab.getAttribute( 'data-code-tab' ) === 'api';
    codeTabs.forEach( t => {
      const active = t === tab;
      t.classList.toggle( 'active', active );
      t.setAttribute( 'aria-selected', String( active ) );
    } );
    codePanelTs.hidden = isApi;
    codePanelApi.hidden = !isApi;
    if ( codeStatusPill ) {
      codeStatusPill.textContent = isApi ? 'HTTP 200 OK · JSON' : 'TypeScript 5.x';
    }
  };
  codeTabs.forEach( ( tab, idx ) => {
    tab.addEventListener( 'click', () => activateCodeTab( tab ) );
    tab.addEventListener( 'keydown', ( e ) => {
      if ( e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' ) return;
      e.preventDefault();
      const next = codeTabs[ ( idx + ( e.key === 'ArrowRight' ? 1 : -1 ) + codeTabs.length ) % codeTabs.length ];
      activateCodeTab( next );
      next.focus();
    } );
  } );
}

if ( btnCopyProfileCode && codePanelTs && codePanelApi ) {
  btnCopyProfileCode.addEventListener( 'click', () => {
    const activePanel = codePanelApi.hidden ? codePanelTs : codePanelApi;
    const label = codePanelApi.hidden ? 'danushka.ts' : 'GET /api/v1/profile JSON';
    copyWithFeedback( activePanel.innerText.trim(), btnCopyProfileCode, `Copied ${ label }` );
  } );
}

// One-click email copy in Contact section
const btnCopyEmail = document.getElementById( 'btnCopyEmail' );
if ( btnCopyEmail ) {
  btnCopyEmail.addEventListener( 'click', () => {
    copyWithFeedback( 'its.danushka@gmail.com', btnCopyEmail, 'Copied its.danushka@gmail.com' );
  } );
}

// Top App Bar active section scrollspy
const spySections = navLinks
  .map( link => document.getElementById( link.getAttribute( 'href' ).slice( 1 ) ) )
  .filter( Boolean );

if ( spySections.length ) {
  const setActiveNav = ( id ) => {
    navLinks.forEach( l => l.classList.toggle( 'active', l.getAttribute( 'href' ) === `#${ id }` ) );
  };
  const spyObs = new IntersectionObserver( ( entries ) => {
    entries.forEach( entry => {
      if ( entry.isIntersecting ) setActiveNav( entry.target.id );
    } );
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 } );
  spySections.forEach( sec => spyObs.observe( sec ) );
}

/* ============================================================
   PROJECTS ENGINE - Markdown-driven GitHub Integration
   ============================================================ */
const DEFAULT_PROJECTS = [
  {
    "id": "axon",
    "repo": "https://github.com/Danushka-Madushan/axon",
    "title": "Axon - Local-First MCP Server",
    "description": "Local-first Model Context Protocol server and VS Code control center giving AI clients OAuth 2.0/PKCE-protected, approval-gated workspace access with managed remote tunnels.",
    "tags": [ "TypeScript", "MCP", "VS Code", "OAuth 2.0" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/axon" }
  },
  {
    "id": "animepahe-cli",
    "repo": "https://github.com/Danushka-Madushan/animepahe-cli",
    "title": "AnimePahe CLI",
    "description": "High-performance C++ command-line tool for downloading anime with batch support, quality filters, ZIP packaging, and auto-updating.",
    "tags": [ "C++", "CLI", "RE2", "Automation" ],
    "branch": "main",
    "featured": true,
    "stars": 100,
    "links": { "github": "https://github.com/Danushka-Madushan/animepahe-cli" }
  },
  {
    "id": "greenhouse-automation-system",
    "repo": "https://github.com/Danushka-Madushan/greenhouse-automation-system",
    "title": "GreenOS - Greenhouse Automation",
    "description": "Affordable IoT remote monitoring and automation system for greenhouses with real-time sensors, autonomous climate control, and cloud telemetry.",
    "tags": [ "IoT", "Arduino", "ASP.NET Core", "React", "TypeScript" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/greenhouse-automation-system" }
  },
  {
    "id": "smart-wall-socket",
    "repo": "https://github.com/Danushka-Madushan/smart-wall-socket",
    "title": "Smart Wall Socket",
    "description": "ESP32-powered remote control smart wall socket with real-time power consumption and electricity usage monitoring.",
    "tags": [ "IoT", "ESP32", "Hardware", "Kotlin", "C++" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/smart-wall-socket" }
  },
  {
    "id": "SnapShop",
    "repo": "https://github.com/Danushka-Madushan/SnapShop",
    "title": "SnapShop - Visual Shopping",
    "description": "Android application built with Jetpack Compose, Google ML Kit, and Gemini API for visual product discovery and shopping.",
    "tags": [ "Kotlin", "Jetpack Compose", "ML Kit", "Gemini API" ],
    "branch": "master",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/SnapShop" }
  },
  {
    "id": "electricity-outage-tracker",
    "repo": "https://github.com/Danushka-Madushan/electricity-outage-tracker",
    "title": "Electricity Outage Tracker",
    "description": "Data structures and algorithms showcase utilizing graph traversal, trie trees, and priority heap queues for grid outage monitoring.",
    "tags": [ "TypeScript", "Algorithms", "Graphs", "Trie" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/electricity-outage-tracker" }
  },
  {
    "id": "lernio",
    "repo": "https://github.com/Danushka-Madushan/lernio",
    "title": "Lernio LMS",
    "description": "Next-generation multi-tenant Educational Learning Management System built with Next.js 16, React 19, Prisma, PostgreSQL, and Cloudflare R2 video storage.",
    "tags": [ "Next.js", "React", "TypeScript", "Prisma", "Cloudflare R2" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/lernio" }
  },
  {
    "id": "HardwareMonitor",
    "repo": "https://github.com/Danushka-Madushan/HardwareMonitor",
    "title": "HardwareMonitor - Floating Desktop Widget",
    "description": "Minimalistic, lightweight floating Windows desktop widget for real-time CPU, GPU, and RAM telemetry built with C# and .NET 10 WPF.",
    "tags": [ "C#", ".NET 10", "WPF", "Windows", "Hardware" ],
    "branch": "master",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/HardwareMonitor" }
  },
  {
    "id": "stream-proxy-worker",
    "repo": "https://github.com/Danushka-Madushan/stream-proxy-worker",
    "title": "Stream Proxy Worker",
    "description": "Cloudflare Worker edge proxy for media streams (HLS, MP4) that preserves referrer headers, enables CORS, and secures endpoints.",
    "tags": [ "Cloudflare Workers", "TypeScript", "Streaming", "Edge" ],
    "branch": "main",
    "featured": true,
    "stars": 7,
    "links": { "github": "https://github.com/Danushka-Madushan/stream-proxy-worker" }
  },
  {
    "id": "mobiscreen",
    "repo": "https://github.com/Danushka-Madushan/mobiscreen",
    "title": "MobiScreen - Theatrical Playback & Teleprompter",
    "description": "Low-latency, dual-screen theatrical playback engine & synchronized mobile teleprompter built for stage performances and presentations.",
    "tags": [ "Node.js", "WebSockets", "JavaScript", "Full-Stack" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/mobiscreen" }
  },
  {
    "id": "burnlink",
    "repo": "https://github.com/Danushka-Madushan/burnlink",
    "title": "BurnLink",
    "description": "Zero-dependency single-use secret sharing URL shortener running on Deno Deploy and Deno KV with anti-crawler interstitial protection.",
    "tags": [ "TypeScript", "Deno Deploy", "Deno KV", "Security" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/burnlink" }
  },
  {
    "id": "LifeLineConnect",
    "repo": "https://github.com/Danushka-Madushan/LifeLineConnect",
    "title": "LifeLineConnect",
    "description": "Hospital Blood Bank network demonstrating hybrid database architecture across Oracle PL/SQL, MongoDB, and C# backend.",
    "tags": [ "C#", "Oracle SQL", "PL/SQL", "MongoDB", "React" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/LifeLineConnect" }
  },
  {
    "id": "watchtime",
    "repo": "https://github.com/Danushka-Madushan/watchtime",
    "title": "WatchTime - Personal Watchlist",
    "description": "Sleek, high-performance personal movie & series watchlist application synchronized directly with GitHub, built with React 19, TypeScript, and Tailwind CSS v4.",
    "tags": [ "React", "TypeScript", "Vite", "Tailwind CSS" ],
    "branch": "main",
    "featured": true,
    "links": { "github": "https://github.com/Danushka-Madushan/watchtime" }
  },
  {
    "id": "hloween",
    "repo": "https://github.com/Danushka-Madushan/hloween",
    "title": "Halloween Scare Kiosk & ESP32 Node",
    "description": "Automated interactive Halloween scare system connecting an ESP32 ultrasonic door node via UDP Wi-Fi triggers with a fullscreen Windows .NET 10 WPF kiosk.",
    "tags": [ "IoT", "ESP32", "C#", ".NET 10", "WPF" ],
    "branch": "main",
    "links": { "github": "https://github.com/Danushka-Madushan/hloween" }
  },
  {
    "id": "poll-maker",
    "repo": "https://github.com/Danushka-Madushan/poll-maker",
    "title": "Halloween Poll Maker",
    "description": "Real-time, zero-friction live voting engine built with React 19, TypeScript, and Firebase for Halloween events, featuring instant QR join and dual-screen sync.",
    "tags": [ "React", "TypeScript", "Firebase", "Tailwind CSS" ],
    "branch": "main",
    "links": { "github": "https://github.com/Danushka-Madushan/poll-maker" }
  },
  {
    "id": "SVG-2-PNG",
    "repo": "https://github.com/Danushka-Madushan/SVG-2-PNG",
    "title": "SVG-2-PNG Converter",
    "description": "Browser-based vector image conversion tool with customizable scale factors and aspect ratio preservation.",
    "tags": [ "React", "TypeScript", "Vite", "Tailwind CSS" ],
    "branch": "main",
    "links": { "github": "https://github.com/Danushka-Madushan/SVG-2-PNG" }
  },
  {
    "id": "google-advanced-search-builder",
    "repo": "https://github.com/Danushka-Madushan/google-advanced-search-builder",
    "title": "Google Advanced Search Builder",
    "description": "Interactive visual query generator covering every Google search operator, producing live shareable links.",
    "tags": [ "React", "TypeScript", "Vite", "Search" ],
    "branch": "main",
    "links": { "github": "https://github.com/Danushka-Madushan/google-advanced-search-builder" }
  },
  {
    "id": "cloudflare-clearance-viewer",
    "repo": "https://github.com/Danushka-Madushan/cloudflare-clearance-viewer",
    "title": "Cloudflare Clearance Viewer",
    "description": "Browser extension to view and copy cf_clearance tokens instantly from protected sites without opening DevTools.",
    "tags": [ "TypeScript", "CRXJS", "Browser Extension", "Security" ],
    "branch": "main",
    "links": { "github": "https://github.com/Danushka-Madushan/cloudflare-clearance-viewer" }
  },
  {
    "id": "cSnake",
    "repo": "https://github.com/Danushka-Madushan/cSnake",
    "title": "cSnake",
    "description": "Lightweight, cross-platform terminal-based Snake game written in modern C++ with ANSI rendering and zero external game engine bloat.",
    "tags": [ "C++", "CLI", "Game Dev" ],
    "branch": "main",
    "links": { "github": "https://github.com/Danushka-Madushan/cSnake" }
  }
];

let projectsList = [];
let activeFilter = 'all';
let activeProject = null;
const { fetchLiveReadme } = createReadmeService();

// README fetching, branch-aware cache access, and relative URL rewriting live
// in js/services/readme-service.js; markdown rendering and the dialog's loading
// and error markup live in js/services/readme-renderer.js so both can be tested.
const renderMarkdownContent = createMarkdownRenderer();

// Render project cards into the grid
const renderProjects = () => {
  const grid = document.getElementById( 'projectsGrid' );
  if ( !grid ) return;

  const filtered = projectsList.filter( p => matchesProjectFilter( p, activeFilter ) );

  grid.innerHTML = '';

  if ( filtered.length === 0 ) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 48px; color: var(--md-on-surface-variant);">No projects match the selected category.</div>';
    return;
  }

  filtered.forEach( ( p ) => {
    const card = document.createElement( 'article' );
    card.className = 'project-card rv in';
    card.setAttribute( 'data-project-id', p.id || p.repo );

    card.innerHTML = createProjectCardMarkup( p, window.location.origin );

    card.querySelector( '.btn-view-readme' ).addEventListener( 'click', ( e ) => {
      e.stopPropagation();
      openProjectModal( p );
    } );

    card.addEventListener( 'click', ( e ) => {
      if ( e.target.closest( 'a' ) || e.target.closest( 'button' ) ) return;
      openProjectModal( p );
    } );

    grid.appendChild( card );
  } );

  // Update badge counts
  updateFilterCounts();
};

const updateFilterCounts = () => {
  const counts = countProjectsByFilter( projectsList );
  const countEl = ( id, val ) => {
    const el = document.getElementById( id );
    if ( el ) el.textContent = `(${ val })`;
  };
  countEl( 'countAll', counts.all );
  countEl( 'countFeatured', counts.featured );
  countEl( 'countCpp', counts.cpp );
  countEl( 'countTs', counts.ts );
  countEl( 'countIot', counts.iot );
  countEl( 'countCloud', counts.cloud );
};

// Open Project Detail Dialog
const projectModal = document.getElementById( 'projectModal' );
const dialogTitle = document.getElementById( 'dialogTitle' );
const dialogBranch = document.getElementById( 'dialogBranch' );
const dialogRepoLink = document.getElementById( 'dialogRepoLink' );
const dialogBody = document.getElementById( 'dialogBody' );
const btnRefreshReadme = document.getElementById( 'btnRefreshReadme' );
const refreshIcon = document.getElementById( 'refreshIcon' );
const btnCloseDialog = document.getElementById( 'btnCloseDialog' );

const openProjectModal = async ( project, forceRefresh = false ) => {
  activeProject = project;
  dialogTitle.textContent = project.title || project.id;
  dialogBranch.textContent = project.branch || 'main';
  dialogRepoLink.href = safeLinkUrl( project.links?.github || project.repo, window.location.origin ) || '#';
  dialogBody.scrollTop = 0;

  // Show skeleton loader
  dialogBody.innerHTML = README_SKELETON_MARKUP;

  if ( !projectModal.open ) {
    projectModal.showModal();
  }

  try {
    const rawMarkdown = await fetchLiveReadme( project, forceRefresh );
    const html = await renderMarkdownContent( rawMarkdown, project.repo, project.branch );
    dialogBody.innerHTML = `<div class="markdown-render">${ html }</div>`;

    // Attach copy buttons to code blocks
    dialogBody.querySelectorAll( 'pre' ).forEach( pre => {
      const copyBtn = document.createElement( 'button' );
      copyBtn.className = 'copy-code-btn';
      copyBtn.type = 'button';
      copyBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">content_copy</span> Copy';
      copyBtn.addEventListener( 'click', ( ev ) => {
        ev.stopPropagation();
        const codeEl = pre.querySelector( 'code' );
        const code = codeEl ? codeEl.innerText : pre.innerText;
        copyWithFeedback( code, copyBtn, 'Copied code snippet' );
      } );
      pre.appendChild( copyBtn );
    } );

    // Ensure external links open in new tab and internal TOC anchors scroll smoothly
    dialogBody.querySelectorAll( 'a' ).forEach( a => {
      const href = a.getAttribute( 'href' ) || '';
      if ( href.startsWith( '#' ) && href.length > 1 ) {
        a.addEventListener( 'click', ( ev ) => {
          const targetId = href.slice( 1 );
          const targetEl = dialogBody.querySelector( '#' + CSS.escape( targetId ) ) ||
            dialogBody.querySelector( '[name="' + CSS.escape( targetId ) + '"]' );
          if ( targetEl ) {
            ev.preventDefault();
            targetEl.scrollIntoView( { behavior: 'smooth' } );
          }
        } );
      } else if ( a.hostname && a.hostname !== window.location.hostname ) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    } );

  } catch ( err ) {
    dialogBody.innerHTML = createReadmeErrorMarkup( err?.message );
    document.getElementById( 'btnRetryReadme' )?.addEventListener( 'click', () => openProjectModal( project, true ) );
  }
};

// Close Dialog buttons
btnCloseDialog.addEventListener( 'click', () => projectModal.close() );

// Refresh README button
btnRefreshReadme.addEventListener( 'click', async () => {
  if ( !activeProject ) return;
  refreshIcon.classList.add( 'spin-anim' );
  btnRefreshReadme.disabled = true;
  try {
    await openProjectModal( activeProject, true );
  } finally {
    setTimeout( () => {
      refreshIcon.classList.remove( 'spin-anim' );
      btnRefreshReadme.disabled = false;
    }, 500 );
  }
} );

// Modern Web Guidance: Light-dismiss fallback for browsers without native 'closedBy' support (Safari)
const setupLightDismiss = ( dialogEl ) => {
  if ( !( 'closedBy' in HTMLDialogElement.prototype ) ) {
    dialogEl.addEventListener( 'click', ( event ) => {
      if ( event.target !== dialogEl ) return;
      const rect = dialogEl.getBoundingClientRect();
      const inDialog = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      if ( !inDialog ) dialogEl.close();
    } );
  }
};
setupLightDismiss( projectModal );

// Filter Chips Event Handling
const filterRow = document.getElementById( 'projectFilters' );
if ( filterRow ) {
  filterRow.addEventListener( 'click', ( e ) => {
    const btn = e.target.closest( '.filter-chip' );
    if ( !btn ) return;
    filterRow.querySelectorAll( '.filter-chip' ).forEach( b => {
      const isActive = b === btn;
      b.classList.toggle( 'active', isActive );
      b.setAttribute( 'aria-pressed', String( isActive ) );
    } );
    activeFilter = btn.getAttribute( 'data-filter' ) || 'all';
    renderProjects();
  } );
}

// Config Helper Dialog Handling
const configModal = document.getElementById( 'configModal' );
const btnOpenConfig = document.getElementById( 'btnOpenConfig' );
const btnCloseConfigDialog = document.getElementById( 'btnCloseConfigDialog' );
const configTextarea = document.getElementById( 'configTextarea' );
const btnCopyConfig = document.getElementById( 'btnCopyConfig' );
const quickRepoInput = document.getElementById( 'quickRepoInput' );
const btnGenerateSnippet = document.getElementById( 'btnGenerateSnippet' );

setupLightDismiss( configModal );

if ( btnOpenConfig ) {
  btnOpenConfig.addEventListener( 'click', () => {
    configTextarea.value = formatCatalogForConfig( projectsList );
    configModal.showModal();
  } );
}

if ( btnCloseConfigDialog ) {
  btnCloseConfigDialog.addEventListener( 'click', () => configModal.close() );
}

if ( btnCopyConfig ) {
  btnCopyConfig.addEventListener( 'click', () => {
    copyWithFeedback( configTextarea.value, btnCopyConfig, 'Copied projects.json to clipboard' );
  } );
}

if ( btnGenerateSnippet ) {
  btnGenerateSnippet.addEventListener( 'click', async () => {
    const val = quickRepoInput.value.trim();
    if ( !val ) {
      alert( 'Please paste a valid GitHub repository URL.' );
      return;
    }
    const { owner, repo } = parseRepoMeta( val );
    if ( !repo ) {
      alert( 'Could not extract repository name. Ensure URL matches https://github.com/owner/repo' );
      return;
    }

    btnGenerateSnippet.disabled = true;
    btnGenerateSnippet.innerHTML = '<span class="material-symbols-outlined spin-anim" aria-hidden="true">sync</span> Generating…';

    try {
      // Attempt to pull README to get title & first paragraph
      let title = repo;
      let description = '';
      try {
        const raw = await fetchLiveReadme( { repo: val, branch: 'HEAD' }, true );
        ( { title, description } = extractReadmeSummary( raw, repo ) );
      } catch ( e ) { }

      const snippet = createProjectSnippet( { owner, repo, title, description } );

      configTextarea.value = formatSnippetForConfig( snippet );
      alert( `Generated configuration for ${ repo }! Copy from the text box below and paste it into data/projects.json.` );
    } finally {
      btnGenerateSnippet.disabled = false;
      btnGenerateSnippet.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">auto_fix_high</span> Generate';
    }
  } );
}

// Initialize Projects Data
const initProjects = async () => {
  projectsList = await resolveCatalogEntries( projectsFetchPromise, 'projects', DEFAULT_PROJECTS );
  renderProjects();
};

const DEFAULT_RESEARCH = [
  {
    id: 'luhn-algorithm',
    title: 'Luhn Algorithm (Mod 10)',
    eyebrow: '01 · Checksum & Verification',
    summary: 'How payment card numbers, phone IMEIs, and ID numbers catch accidental digit typos - featuring an interactive step-by-step checker, check-digit generator, use cases, and annotated Python notes.',
    date: '2026-12',
    icon: 'calculate',
    tags: [ 'Modulo 10', 'Checksum', 'Interactive Lab', 'Python' ],
    url: '/code-view/luhn-algorithm/',
    doc: '/code-view/luhn-algorithm/doc.md'
  },
  {
    id: 'w-v-a',
    title: 'Wattage, Voltage & Amperage',
    eyebrow: '02 · Electrical Fundamentals',
    summary: 'How electrical pressure (Volts), current flow (Amps), and power (Watts) connect via P = V × I - with an interactive unit-prefix calculator, AC power factor mode, and step-by-step math.',
    date: '2026-12',
    icon: 'bolt',
    tags: [ 'P = V × I', 'Metric Prefixes', 'Interactive Lab', 'AC / DC' ],
    url: '/code-view/w-v-a/',
    doc: '/code-view/w-v-a/doc.md'
  },
  {
    id: 'resistors',
    title: 'Resistor Color Codes',
    eyebrow: '03 · Electronic Components',
    summary: 'Decode 3, 4, 5, and 6-band axial resistors with a live color-band diagram, the Sri Lankan Sinhala mnemonic (0–9), tolerance bounds, and temperature coefficient drift.',
    date: '2026-12',
    icon: 'memory',
    tags: [ '3–6 Bands', 'Color Code', 'Interactive Lab', 'Electronics' ],
    url: '/code-view/resistors/',
    doc: '/code-view/resistors/doc.md'
  }
];

const renderResearchGrid = ( topics ) => renderResearchTopics( topics, {
  grid: document.getElementById( 'researchGrid' ),
  windowRef: window
} );

const initResearch = async () => {
  const topics = await resolveCatalogEntries( researchFetchPromise, 'topics', DEFAULT_RESEARCH );
  renderResearchGrid( topics );
};

initProjects();
initResearch();
