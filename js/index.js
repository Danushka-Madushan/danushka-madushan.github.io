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
    buttonEl.innerHTML = '<span class="material-symbols-outlined">check</span> Copied';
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
const CACHE_PREFIX = 'readme_cache_';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const parseRepoMeta = ( repoUrl ) => {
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

const getIconForProject = ( p ) => {
  const tags = ( p.tags || [] ).join( ' ' ).toLowerCase();
  if ( tags.includes( 'c++' ) || tags.includes( 'game' ) ) return 'code';
  if ( tags.includes( 'iot' ) || tags.includes( 'hardware' ) || tags.includes( 'arduino' ) || tags.includes( 'esp32' ) ) return 'sensors';
  if ( tags.includes( 'cloud' ) || tags.includes( 'deno' ) || tags.includes( 'worker' ) ) return 'cloud_sync';
  if ( tags.includes( 'extension' ) ) return 'extension';
  if ( tags.includes( 'react' ) || tags.includes( 'typescript' ) ) return 'terminal';
  if ( tags.includes( 'kotlin' ) || tags.includes( 'android' ) ) return 'phone_android';
  return 'folder_code';
};

// Resolve relative image and link paths in Markdown
const resolveMarkdownRelativeUrls = ( markdown, repoUrl, branch = 'HEAD' ) => {
  const { owner, repo } = parseRepoMeta( repoUrl );
  const rawBase = `https://raw.githubusercontent.com/${ owner }/${ repo }/${ branch }`;
  const blobBase = `https://github.com/${ owner }/${ repo }/blob/${ branch }`;

  let out = markdown;

  // 1. Linked badge images with relative links: [![alt](img_url)](relative_path)
  out = out.replace( /\[\s*(!\[[^\]]*\]\([^)]+\))\s*\]\((?!https?:\/\/|mailto:|#|\/)([^)]+)\)/g, ( match, imgMd, path ) => {
    const clean = path.replace( /^\.\//, '' ).trim();
    const isAsset = /\.(png|jpe?g|gif|svg|webp|ico|mp4|webm|zip|tar|gz|pdf)$/i.test( clean );
    const target = isAsset ? `${ rawBase }/${ clean }` : `${ blobBase }/${ clean }`;
    return `[${ imgMd }](${ target })`;
  } );

  // 2. Markdown image: ![alt](path)
  out = out.replace( /!\[([^\]]*)\]\((?!https?:\/\/|data:|\/|#)([^)]+)\)/g, ( match, alt, path ) => {
    const clean = path.replace( /^\.\//, '' ).trim();
    return `![${ alt }](${ rawBase }/${ clean })`;
  } );

  // 3. HTML img tag: <img src="path">
  out = out.replace( /<img([^>]+)src=["'](?!https?:\/\/|data:|\/|#)([^"']+)["']([^>]*)>/gi, ( match, before, src, after ) => {
    const clean = src.replace( /^\.\//, '' ).trim();
    return `<img${ before }src="${ rawBase }/${ clean }"${ after }>`;
  } );

  // 4. Markdown links: [text](path)
  out = out.replace( /\[([^\]]+)\]\((?!https?:\/\/|mailto:|#|\/)([^)]+)\)/g, ( match, text, path ) => {
    const clean = path.replace( /^\.\//, '' ).trim();
    const isAsset = /\.(png|jpe?g|gif|svg|webp|ico|mp4|webm|zip|tar|gz|pdf)$/i.test( clean );
    const target = isAsset ? `${ rawBase }/${ clean }` : `${ blobBase }/${ clean }`;
    return `[${ text }](${ target })`;
  } );

  return out;
};

// Fetch README from GitHub with caching
const fetchLiveReadme = async ( project, forceRefresh = false ) => {
  const { owner, repo } = parseRepoMeta( project.repo );
  const branch = project.branch || 'HEAD';
  const cacheKey = `${ CACHE_PREFIX }${ owner }_${ repo }`;

  if ( !forceRefresh ) {
    const cached = sessionStorage.getItem( cacheKey );
    if ( cached ) {
      try {
        const data = JSON.parse( cached );
        if ( Date.now() - data.time < CACHE_TTL ) {
          return data.markdown;
        }
      } catch ( e ) { }
    }
  }

  const bust = forceRefresh ? `?_t=${ Date.now() }` : '';
  const primaryUrl = `https://raw.githubusercontent.com/${ owner }/${ repo }/${ branch }/README.md${ bust }`;

  let res = await fetch( primaryUrl );
  if ( !res.ok && ( branch === 'HEAD' || branch === 'main' ) ) {
    const altBranch = branch === 'main' ? 'master' : 'main';
    const altRes = await fetch( `https://raw.githubusercontent.com/${ owner }/${ repo }/${ altBranch }/README.md${ bust }` );
    if ( altRes.ok ) res = altRes;
  }

  if ( !res.ok ) {
    throw new Error( `Could not load README.md (HTTP ${ res.status }). Check repository visibility and README existence.` );
  }

  const markdown = await res.text();
  sessionStorage.setItem( cacheKey, JSON.stringify( { time: Date.now(), markdown } ) );
  return markdown;
};

let markdownDepsPromise = null;
const loadMarkdownDeps = () => {
  if ( !markdownDepsPromise ) {
    markdownDepsPromise = Promise.all( [ import( 'marked' ), import( 'dompurify' ) ] )
      .then( ( [ { marked }, purifyMod ] ) => ( {
        marked,
        DOMPurify: purifyMod.default || purifyMod
      } ) )
      .catch( ( err ) => {
        markdownDepsPromise = null;
        throw err;
      } );
  }
  return markdownDepsPromise;
};

// Render markdown to HTML safely using lazily loaded marked & DOMPurify
const renderMarkdownContent = async ( rawMd, repoUrl, branch ) => {
  const resolved = resolveMarkdownRelativeUrls( rawMd, repoUrl, branch );
  try {
    const { marked, DOMPurify } = await loadMarkdownDeps();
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

// Render project cards into the grid
const renderProjects = () => {
  const grid = document.getElementById( 'projectsGrid' );
  if ( !grid ) return;

  const filtered = projectsList.filter( p => {
    if ( activeFilter === 'all' ) return true;
    if ( activeFilter === 'featured' ) return !!p.featured;
    const tags = ( p.tags || [] ).join( ' ' ).toLowerCase();
    if ( activeFilter === 'cpp' ) return tags.includes( 'c++' ) || tags.includes( 'game' );
    if ( activeFilter === 'ts' ) return tags.includes( 'typescript' ) || tags.includes( 'react' ) || tags.includes( 'javascript' );
    if ( activeFilter === 'iot' ) return tags.includes( 'iot' ) || tags.includes( 'hardware' ) || tags.includes( 'arduino' ) || tags.includes( 'esp32' );
    if ( activeFilter === 'cloud' ) return tags.includes( 'cloud' ) || tags.includes( 'deno' ) || tags.includes( 'worker' ) || tags.includes( 'automation' ) || tags.includes( 'cli' );
    return true;
  } );

  grid.innerHTML = '';

  if ( filtered.length === 0 ) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 48px; color: var(--md-on-surface-variant);">No projects match the selected category.</div>';
    return;
  }

  filtered.forEach( ( p, idx ) => {
    const card = document.createElement( 'article' );
    card.className = 'project-card rv in';
    card.setAttribute( 'data-project-id', p.id || p.repo );

    const icon = getIconForProject( p );
    const branch = p.branch || 'HEAD';
    const repoUrl = p.links?.github || p.repo;

    let badgesHtml = '';
    if ( p.featured ) badgesHtml += '<span class="project-badge featured">Featured</span>';
    if ( p.stars ) badgesHtml += `<span class="project-badge stars"><span class="material-symbols-outlined">star</span> ${ p.stars }</span>`;
    badgesHtml += `<span class="project-badge">${ branch }</span>`;

    let tagsHtml = '';
    ( p.tags || [] ).slice( 0, 4 ).forEach( t => {
      tagsHtml += `<span class="project-tag">${ t }</span>`;
    } );

    card.innerHTML = `
      <div>
        <div class="project-card-top">
          <div class="project-icon-box">
            <span class="material-symbols-outlined">${ icon }</span>
          </div>
          <div class="project-badges">
            ${ badgesHtml }
          </div>
        </div>
        <h3 class="project-title">${ p.title || p.id || 'Project' }</h3>
        <p class="project-desc">${ p.description || 'Live GitHub project repository with documentation.' }</p>
        <div class="project-tags">
          ${ tagsHtml }
        </div>
      </div>
      <div class="project-actions">
        <button class="btn btn-filled state-layer btn-view-readme" data-id="${ p.id }">
          <span class="material-symbols-outlined">description</span> View README
        </button>
        <a class="btn btn-outlined state-layer" href="${ repoUrl }" target="_blank" rel="noopener" title="Open repository in GitHub">
          Repo <span class="material-symbols-outlined">arrow_outward</span>
        </a>
      </div>
    `;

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
  const getCount = ( fn ) => projectsList.filter( fn ).length;
  const countEl = ( id, val ) => {
    const el = document.getElementById( id );
    if ( el ) el.textContent = `(${ val })`;
  };
  countEl( 'countAll', projectsList.length );
  countEl( 'countFeatured', getCount( p => !!p.featured ) );
  countEl( 'countCpp', getCount( p => ( p.tags || [] ).some( t => t.toLowerCase().includes( 'c++' ) || t.toLowerCase().includes( 'game' ) ) ) );
  countEl( 'countTs', getCount( p => ( p.tags || [] ).some( t => t.toLowerCase().includes( 'typescript' ) || t.toLowerCase().includes( 'react' ) || t.toLowerCase().includes( 'javascript' ) ) ) );
  countEl( 'countIot', getCount( p => ( p.tags || [] ).some( t => t.toLowerCase().includes( 'iot' ) || t.toLowerCase().includes( 'hardware' ) || t.toLowerCase().includes( 'arduino' ) || t.toLowerCase().includes( 'esp32' ) ) ) );
  countEl( 'countCloud', getCount( p => ( p.tags || [] ).some( t => t.toLowerCase().includes( 'cloud' ) || t.toLowerCase().includes( 'deno' ) || t.toLowerCase().includes( 'worker' ) || t.toLowerCase().includes( 'automation' ) || t.toLowerCase().includes( 'cli' ) ) ) );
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
  dialogRepoLink.href = project.links?.github || project.repo;
  dialogBody.scrollTop = 0;

  // Show skeleton loader
  dialogBody.innerHTML = `
    <div class="md-skeleton">
      <div class="md-skeleton-line md-skeleton-title"></div>
      <div class="md-skeleton-line" style="width: 85%;"></div>
      <div class="md-skeleton-line" style="width: 92%;"></div>
      <div class="md-skeleton-line" style="width: 70%;"></div>
      <div class="md-skeleton-line" style="height: 120px; border-radius: 12px; margin-top: 14px;"></div>
    </div>
  `;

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
      copyBtn.innerHTML = '<span class="material-symbols-outlined">content_copy</span> Copy';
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
    dialogBody.innerHTML = `
      <div style="padding: 40px 20px; text-align: center;">
        <span class="material-symbols-outlined" style="font-size: 48px; color: var(--md-outline); margin-bottom: 12px;">cloud_off</span>
        <h4 style="font-family: var(--f-display); font-size: 18px; margin-bottom: 8px;">Unable to load README from GitHub</h4>
        <p style="color: var(--md-on-surface-variant); font-size: 14px; max-width: 440px; margin: 0 auto 20px;">
          ${ err.message }
        </p>
        <button class="btn btn-filled state-layer" id="btnRetryReadme">
          <span class="material-symbols-outlined">refresh</span> Retry
        </button>
      </div>
    `;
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
      b.setAttribute( 'aria-selected', String( isActive ) );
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
    configTextarea.value = JSON.stringify( { version: '1.0', projects: projectsList }, null, 2 );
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
    btnGenerateSnippet.innerHTML = '<span class="material-symbols-outlined spin-anim">sync</span> Generating…';

    try {
      // Attempt to pull README to get title & first paragraph
      let title = repo;
      let description = '';
      try {
        const raw = await fetchLiveReadme( { repo: val, branch: 'HEAD' }, true );
        const lines = raw.split( '\n' );
        for ( const line of lines ) {
          const t = line.trim();
          if ( !title || title === repo ) {
            if ( /^#\s+(.+)$/.test( t ) ) {
              title = t.replace( /^#\s+/, '' ).replace( /<[^>]+>/g, '' ).trim();
            }
          } else if ( !description && t && !t.startsWith( '#' ) && !t.startsWith( '<' ) && !t.startsWith( '[![' ) && !t.startsWith( '```' ) ) {
            description = t.replace( /<[^>]+>/g, '' ).replace( /\[([^\]]+)\]\([^)]+\)/g, '$1' ).trim().slice( 0, 140 );
          }
        }
      } catch ( e ) { }

      const snippet = {
        id: repo,
        repo: `https://github.com/${ owner }/${ repo }`,
        title: title || repo,
        description: description || 'Repository documentation and features.',
        tags: [ "Open Source" ],
        branch: "main",
        featured: false,
        links: { github: `https://github.com/${ owner }/${ repo }` }
      };

      configTextarea.value = `// Paste this project object into data/projects.json:\n` + JSON.stringify( snippet, null, 2 );
      alert( `Generated configuration for ${ repo }! Copy from the text box below and paste it into data/projects.json.` );
    } finally {
      btnGenerateSnippet.disabled = false;
      btnGenerateSnippet.innerHTML = '<span class="material-symbols-outlined">auto_fix_high</span> Generate';
    }
  } );
}

// Initialize Projects Data
const initProjects = async () => {
  try {
    const res = await projectsFetchPromise;
    if ( res && res.ok ) {
      const data = await res.json();
      projectsList = Array.isArray( data.projects ) && data.projects.length > 0 ? data.projects : DEFAULT_PROJECTS;
    } else {
      projectsList = DEFAULT_PROJECTS;
    }
  } catch ( err ) {
    // Fallback for file:/// protocol or offline usage
    projectsList = DEFAULT_PROJECTS;
  }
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
  }
];

const renderResearchTopics = ( topics ) => {
  const grid = document.getElementById( 'researchGrid' );
  if ( !grid ) return;

  grid.innerHTML = '';
  topics.forEach( ( topic ) => {
    const card = document.createElement( 'article' );
    card.className = 'research-card rv in';

    const icon = topic.icon || 'science';
    const topicUrl = topic.url || `/code-view/${ topic.id }/`;
    const tagsHtml = ( topic.tags || [] )
      .slice( 0, 4 )
      .map( t => `<span class="project-tag">${ t }</span>` )
      .join( '' );

    card.innerHTML = `
      <div class="research-card-main">
        <div class="research-meta-row">
          <div class="project-icon-box">
            <span class="material-symbols-outlined">${ icon }</span>
          </div>
          <div class="project-badges">
            <span class="project-badge featured">Interactive</span>
            <span class="project-badge">${ topic.date || '2026' }</span>
          </div>
        </div>
        <div class="research-eyebrow">${ topic.eyebrow || 'Code View' }</div>
        <h3 class="research-title">${ topic.title }</h3>
        <p class="research-desc">${ topic.summary || '' }</p>
        <div class="project-tags">${ tagsHtml }</div>
        <div class="research-actions">
          <a class="btn btn-filled state-layer" href="${ topicUrl }">
            <span class="material-symbols-outlined">terminal</span> Open Topic
          </a>
          ${ topic.doc ? `<a class="btn btn-outlined state-layer" href="${ topic.doc }" target="_blank" rel="noopener">doc.md <span class="material-symbols-outlined">arrow_outward</span></a>` : '' }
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
    `;

    card.addEventListener( 'click', ( e ) => {
      if ( e.target.closest( 'a' ) || e.target.closest( 'button' ) ) return;
      window.location.href = topicUrl;
    } );
    grid.appendChild( card );
  } );
};

const initResearch = async () => {
  let topics = DEFAULT_RESEARCH;
  try {
    const res = await researchFetchPromise;
    if ( res && res.ok ) {
      const data = await res.json();
      if ( Array.isArray( data.topics ) && data.topics.length > 0 ) {
        topics = data.topics;
      }
    }
  } catch ( err ) {
    // Fallback to DEFAULT_RESEARCH offline
  }
  renderResearchTopics( topics );
};

initProjects();
initResearch();
