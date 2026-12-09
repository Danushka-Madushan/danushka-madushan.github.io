# Design System Reference

Single source of truth for the visual language of **danushka-madushan.github.io**.
Use this document when building or changing any page so every surface feels like the same product.

- **Design language:** Material 3 (light theme only), blue seed `#0B57D0`.
- **Stack:** static multi-page site, Vite, vanilla JS ES modules, plain CSS (no preprocessor, no framework).
- **Scope of this document:** describes what the code does today, marks the **canonical** values to follow for new work, and lists the places where existing pages deviate (section 13) so they can be unified deliberately rather than by accident.

> Rule of thumb: if a value exists as a token below, use the token. If it does not, do not invent a one-off; add it to the token set first.

---

## 1. Pages and stylesheets

| Page | Stylesheet | Role | Token set |
|---|---|---|---|
| `index.html` | `css/index.css` | Portfolio home (hero, about, skills, focus, projects, research, contact) | M3 (canonical) |
| `code-view/luhn-algorithm/index.html` | `css/research.css` | Research topic with interactive lab | M3 (canonical) |
| `code-view/w-v-a/index.html` | `css/research.css` | Research topic with interactive lab | M3 (canonical) |
| `code-view/resistors/index.html` | `css/research.css` | Research topic with interactive lab & current-limit calculator | M3 (canonical) |
| `idea.html` | `css/idea.css` | IdeaVault app (drawer + editor) | M3, slightly different neutrals |
| `certifications.html` | `css/certifications.css` | Certification hub (search + cards) | Separate "Fluent/slate" tokens |

`css/index.css` and `css/research.css` define the **canonical** token set and component styles. Anything new should match them.

Each page links its stylesheet directly; there is no shared base file yet. Tokens are therefore duplicated per stylesheet (see section 13 for the consolidation recommendation).

---

## 2. Design principles

1. **Calm and light.** Off-white surfaces, one blue accent, generous whitespace. No dark mode; pages declare `<meta name="color-scheme" content="light">`.
2. **One accent.** Blue (`--md-primary`) carries emphasis. Secondary (blue-grey) and tertiary (muted purple) are supporting roles for tonal fills, never competing accents.
3. **Containers over shadows.** Structure comes from 1px outlines and surface tiers; elevation is reserved for hover, floating UI, and overlays.
4. **Pill actions, rounded cards.** Buttons are full pills; cards use large radii.
5. **Typography does the hierarchy.** Display face for headings and key numbers, body face for reading, mono face for data, code, tags, and technical labels.
6. **Motion is functional.** Short, eased, and always disabled under reduced-motion preferences (see section 10).
7. **Accessible by default.** Visible focus, semantic landmarks, decorative icons hidden from assistive tech, live regions for results (section 11).

---

## 3. Color

### 3.1 Canonical palette (`index.css`, `research.css`)

**Brand roles**

| Token | Hex | Use |
|---|---|---|
| `--md-primary` | `#0B57D0` | Links, accents, filled buttons, active tabs, focus ring, eyebrow text |
| `--md-on-primary` | `#FFFFFF` | Text/icons on primary |
| `--md-primary-container` | `#D3E3FD` | Badges, icon tiles, active chips, highlighted values |
| `--md-on-primary-container` | `#041E49` | Text/icons on primary container |
| `--md-secondary` | `#565E71` | Reserved supporting hue |
| `--md-secondary-container` | `#DAE2F9` | Tonal buttons, active nav pill |
| `--md-on-secondary-container` | `#131C2B` | Text/icons on secondary container |
| `--md-tertiary` | `#6E5675` | Syntax function color, check/special-state accents |
| `--md-tertiary-container` | `#F8D8FC` | Star badges, "check" states, third icon tint |
| `--md-on-tertiary-container` | `#28132E` | Text/icons on tertiary container |

**Surfaces and text**

| Token | Hex | Use |
|---|---|---|
| `--md-surface` | `#FAF9FD` | Page background |
| `--md-surface-container-lowest` | `#FFFFFF` | Cards, inputs, dialogs, raised content |
| `--md-surface-container-low` | `#F4F3F8` | Alternate sections, card headers, quiet panels |
| `--md-surface-container` | `#EEEDF2` | Segmented-control tracks, code blocks, scrolled app bar |
| `--md-surface-container-high` | `#E8E7ED` | Badges, hover fills, hairline dividers inside cards |
| `--md-on-surface` | `#1B1B1F` | Primary text |
| `--md-on-surface-variant` | `#45474E` | Secondary text, captions, descriptions |
| `--md-outline` | `#767680` | Hover borders, subtle icons |
| `--md-outline-variant` | `#C6C5D0` | Default borders and dividers |

**Semantic (defined in `research.css`; add to `index.css` when first needed there)**

| Token | Hex | Use |
|---|---|---|
| `--md-success` | `#146C2E` | Success accent |
| `--md-success-container` | `#DCFCE7` | Valid result banner |
| `--md-on-success-container` | `#0B3D1A` | Text on success container |
| `--md-error` | `#B3261E` | Invalid borders, error accent |
| `--md-error-container` | `#FCE8E6` | Invalid result banner |
| `--md-on-error-container` | `#5F1410` | Text on error container |

### 3.2 Fixed (non-token) colors currently in use

These are hardcoded today. Keep them identical wherever they appear, and promote them to tokens when next touched.

| Value | Use |
|---|---|
| `#22C55E` | "Online / live" status dot (avatar dot, hero status pill) |
| `#1A7F37` on `#E6F4EA` | HTTP method tag and status pill in the code card |
| `#F4F8FF` | Primary-tinted highlight surface (highlighted step card, doubled digit tile) |
| `#FCF4FE` | Tertiary-tinted highlight surface (check digit tile) |
| `rgba(11, 87, 208, .25-.42)` | Primary-tinted borders on highlighted/valid-adjacent elements |
| `rgba(110, 86, 117, .32-.48)` | Tertiary-tinted borders |
| `#303036` / `#F4F3F8` / `#A8C7FA` | Snackbar background / text / icon |
| `rgba(15, 20, 28, .65)` | Modal scrim (with 6px blur) |
| `#EA4335` `#FBBC05` `#34A853` | Window-control dots in the code card |

**Syntax highlighting (code card tokens)**

| Class | Color | Meaning |
|---|---|---|
| `.tok-kw` | `#0B57D0` (weight 500) | Keyword |
| `.tok-fn` | `#6E5675` | Function |
| `.tok-str` | `#1A7F37` | String |
| `.tok-prop` | `#9A5B13` | Property |
| `.tok-pn` | `--md-on-surface-variant` | Punctuation |

### 3.3 Color usage rules

- Text is `--md-on-surface` or `--md-on-surface-variant`. Do not use pure black.
- A tinted container always pairs with its `on-*-container` color for text and icons.
- Emphasis inside a heading uses `<span class="accent">` (colored `--md-primary`), one phrase per heading at most.
- State is never conveyed by color alone: pair color with an icon, label, or text change (e.g. result banner icon + title).

---

## 4. Typography

### 4.1 Families

| Token | Stack | Use |
|---|---|---|
| `--f-display` | `'Google Sans Flex', 'Google Sans Flex Fallback', 'Roboto', 'Roboto Fallback', sans-serif` | Headings, brand name, card titles, key numeric results |
| `--f-body` | `'Roboto', 'Roboto Fallback', sans-serif` | Paragraphs, UI labels, buttons |
| `--f-mono` | `'Roboto Mono', ui-monospace, SFMono-Regular, monospace` | Code, tags, badges, data, inputs for numbers, technical captions |

The `* Fallback` faces are Arial-based `@font-face` rules with size/ascent/descent overrides to prevent layout shift while webfonts load. Keep them in the stack.

Fonts load through a `preload` + `onload` swap with a `<noscript>` fallback and `display=swap`. Copy that pattern from `index.html` or the research pages for any new page.

### 4.2 Scale

| Role | Size | Weight | Notes |
|---|---|---|---|
| Hero H1 (home) | `clamp(46px, 7vw, 80px)` | 600 | `line-height 1.02`, `letter-spacing -.02em`, `font-variation-settings 'opsz' 144, 'ROND' 30` |
| Hero H1 (topic page) | `clamp(34px, 5vw, 56px)` | 600 | `line-height 1.06`, same tracking and variation settings |
| Section H2 | `clamp(28px, 4vw, 42px)` | 500 | `line-height 1.15`, `letter-spacing -.01em` |
| Card title (large) | 17-20px | 500 | Display face, `line-height 1.3` |
| Card title (small) | 15-17px | 500 | Display face |
| Hero/lead paragraph | 17px | 400 | `line-height 1.65-1.7`, `--md-on-surface-variant` |
| Section subtitle | 16-16.5px | 400 | `line-height 1.65`, max width ~620px |
| Body | 16px (base) | 400 | `line-height 1.6` |
| Card body | 13.5-14.5px | 400 | `line-height 1.6-1.65`, `--md-on-surface-variant` |
| Button / nav | 13-14px | 500 | `letter-spacing .01em` on buttons |
| Eyebrow | 12px | 700 | Uppercase, `letter-spacing .14em`, `--md-primary` |
| Overline label | 11-12px | 500-700 | Uppercase, `letter-spacing .04-.12em`, `--md-on-surface-variant` |
| Mono data | 11-15px | 500 | Tags 11.5px, inputs 16-18px |

Rules:
- Headings 500 weight except hero H1 (600). Do not use bold (700) in headings.
- 700 is reserved for uppercase eyebrow and overline labels.
- Body copy on cards is always `--md-on-surface-variant`, not full-strength text.
- Numeric inputs and results use the mono face with weight 500.

---

## 5. Shape, elevation, spacing, layout

### 5.1 Shape tokens

| Token | Value | Typical use |
|---|---|---|
| `--shape-xs` | 4px | Small tags, mini digits, inline code, tooltips |
| `--shape-sm` | 8px | Chips, small buttons, inline panels, brand focus area |
| `--shape-md` | 12px | Icon tiles (44px), result boxes, menus, snackbar |
| `--shape-lg` | 16px | Info cards, step cards, 48px icon tiles, FAB, text inputs |
| `--shape-xl` | 28px | Primary cards (project, research, focus, contact, lab, dialogs, code card) |
| `--shape-full` | 999px | Buttons, tabs, pills, nav links, status pills |

### 5.2 Elevation

| Token | Use |
|---|---|
| `--elev-1` | Scrolled app bar, filled/tonal button hover, status pill |
| `--elev-2` | Card hover, mobile menu |
| `--elev-3` | FAB, dialogs, snackbar |

Resting cards use **no shadow**, only a 1px `--md-outline-variant` border. Elevation appears on hover or for floating layers. (`idea.css` also defines `--elev-4` and `--elev-5`; promote them only if a canonical page needs them.)

### 5.3 Layout

| Item | Canonical value |
|---|---|
| Container | `max-width: 1180px` on the home page, `1120px` on topic pages, side padding `24px` (`28px` on topic pages), `20px` at ≤760px |
| Hero container (home) | `1240px`, two-column grid `.88fr / 1.12fr`, gap 36px |
| App bar | Fixed, height **64px**, z-index 100 |
| Anchor offset | `html { scroll-padding-top: 84px }` so anchors clear the app bar |
| Section padding | `88px 0` desktop, `64px 0` at ≤760px |
| Section head | `max-width: 620px`, bottom margin 48px (home) / 40px (topic pages) |
| Alternate section | background `--md-surface-container-low` |
| Card grids | `repeat(auto-fill, minmax(330px, 1fr))`, gap 24px (projects and research); fixed 2/3/4-column grids use gap 16px |
| Hero top padding | 122px (clears the fixed app bar) |

Spacing is an informal 4px/8px scale. Common values: 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 48, 64, 88. Prefer these over new numbers.

### 5.4 Z-index ladder

| Layer | z-index |
|---|---|
| FAB | 90 |
| App bar | 100 |
| Snackbar | 200 |
| Skip link, dialogs | 1000 |

---

## 6. Components

All class names below exist today. Build new UI by composing these.

### 6.1 App bar (`.app-bar`)
- Fixed, 64px, background `rgba(250, 249, 253, .90)` with `backdrop-filter: blur(8px)`.
- On scroll (`.is-scrolled`, toggled when `scrollY > 8`): background `rgba(238, 237, 242, .96)` plus `--elev-1`.
- Left: `.brand` (32px logo + `.brand-name`, display face 17px/500). On topic pages a `.breadcrumb-pill` follows the brand (28px tall, primary-container, mono 11.5px).
- Center: `.nav` of `.nav-link` pills (14px/500, `--md-on-surface-variant`; `.active` uses secondary-container).
- Right: `.nav-actions` with a tonal button and, at ≤760px, `.nav-mobile` hamburger (`.icon-btn`, 40px circle) that toggles `.mobile-menu` (surface-container, `--shape-md`, `--elev-2`, fades/scales in).
- At ≤540px the brand name is hidden; the logo remains.

### 6.2 Buttons (`.btn`)
- Height 40px, full pill, 14px/500, gap 8px, optional 18px leading icon.
- Variants:
  - `.btn-filled`: primary background, hover adds `--elev-1`.
  - `.btn-tonal`: secondary-container background, hover adds `--elev-1`.
  - `.btn-outlined`: transparent, 1px `--md-outline-variant` border, hover border becomes `--md-outline`.
- Compact sizes live inside cards and toolbars: 34px, 36px, or 38px height with 12-18px horizontal padding and 12.5-13px text. Do not exceed 40px.
- Add `.state-layer` for hover/press feedback (8% hover, 12% pressed overlay using `currentColor`).
- Icon-only: `.icon-btn`, 40px circle. FAB: 56px, `--shape-lg`, primary-container, `--elev-3`, fades in after scrolling.

### 6.3 Chips, pills, badges
- **Filter chip / skill chip** (`.filter-chip`, `.chip`): 34px, `--shape-sm`, 1px outline-variant, white fill. Hover: border `--md-outline`. Active filter: primary-container fill, no border. Counts use mono 11px.
- **Segmented tabs** (`.mode-tabs` + `.mode-tab`): pill track (surface-container, 1px border, 4px padding); tabs 36px tall; selected tab is filled primary with on-primary text via `[aria-selected="true"]`.
- **Eyebrow badge** (`.hero-eyebrow`, `.eyebrow-badge`): pill, primary-container, 13px/500, 18px icon.
- **Status pill** (`.projects-status-pill`, `.breadcrumb-pill`, `.hero-status-pill`): pill, 11.5-13px, either primary-container or white with outline.
- **Project badge** (`.project-badge`): mono 11.5px, `--shape-sm`, surface-container-high; `.featured` uses primary-container; `.stars` uses tertiary-container with a filled star icon.
- **Tag** (`.project-tag`): mono 11.5px/500, `--shape-xs`, surface-container.
- **"New" mark** (`.chip-new`): 10px/700 uppercase, primary on primary-container, `--shape-xs`.
- **Preset chip** (`.preset-chip`): 34px min, `--shape-sm`, surface-container-low; hover goes primary-container.

### 6.4 Cards
All cards: white (`--md-surface-container-lowest`) fill, 1px `--md-outline-variant` border, no resting shadow.

| Card | Radius | Padding | Hover |
|---|---|---|---|
| Project / research card | `--shape-xl` | 26px | `--elev-2`, lift `-3px`, border becomes `--md-primary` |
| Focus card | `--shape-xl` | 28px | `--elev-2`, lift `-3px` |
| Contact card | `--shape-xl` | 28px | `--elev-2`, border transparent, arrow icon moves up-right |
| Info card | `--shape-lg` | 24px | none |
| Lab card (calculator shell) | `--shape-xl` | 28px | none |
| Step / fact card | `--shape-lg` | 18-20px | none |

Card anatomy (top to bottom): icon tile (44-48px, `--shape-md`/`--shape-lg`, primary-container) → title (display 17-20px) → description (14-14.5px, variant color) → tags → actions row.

The actions row is separated by a 1px top border in `--md-surface-container-high`, with 14-16px padding above.

Performance hints already in use: `contain: layout style paint` on repeating cards, `content-visibility: auto` on long home sections.

### 6.5 Icon tiles
Square tile with centered Material Symbol. Sizes 44px (`--shape-md`) or 48px (`--shape-lg`). Three tints: `i-primary`, `i-secondary`, `i-tertiary` (matching container + on-container). Warning variant on use-case cards uses its own `.is-warning` treatment.

### 6.6 Form controls
- **Single value input** (`.lab-input`): min-height 52px, 2px outline-variant border, `--shape-lg`, mono 18px/500 with `.06em` tracking, surface fill that becomes white on focus. Invalid: `aria-invalid="true"` turns the border `--md-error`.
- **Composite value + unit** (`.wva-input-group`): 2px border and `--shape-lg` on the wrapper, borderless mono input inside, unit `<select>` on the right in mono 13.5px primary text, separated by a 1px divider. Wrapper gets `:focus-within` primary border and `.is-invalid` error border.
- **Small inline input** (`.wva-pf-input`): 68px × 30px, `--shape-xs`, mono 13px, centered.
- **Search / config inputs** (`.config-input`): pill, 40px, 1px border, primary border on focus.
- **Labels:** display face 15-15.5px/500, above the control, always bound with `for`/`id`.
- All numeric entry uses `type="text"` with `inputmode="decimal"`, `autocomplete="off"`, `spellcheck="false"`, and validation messages exposed via `aria-describedby`.

### 6.6.1 Result banner (`.result-banner`)
Status container with icon, title (display 17.5px/500) and detail (14px). Variants set background, border, and text together:

| Class | Fill | Meaning |
|---|---|---|
| `.is-generate` | primary-container | Neutral/default result |
| `.is-valid` | success-container | Valid/successful |
| `.is-invalid` | error-container | Error or invalid input |
| (none) | surface-container-low | Idle/empty |

The banner is `role="status"` with `aria-live="polite"`. Its leading icon is `aria-hidden`.

### 6.7 Dialog (`dialog.project-dialog`)
- Native `<dialog>`, `width: min(940px, 100vw - 32px)`, `height: min(840px, 100vh - 48px)`, `--shape-xl`, `--elev-3`, 1px border.
- Header: surface-container-low with bottom border, 14px/22px padding, title (display 18px/500, ellipsized) and a mono repo badge; actions on the right are 36px buttons.
- Body: 32px/36px padding (20px/16px at ≤760px), scrolls internally.
- Backdrop: `rgba(15, 20, 28, .65)` with 6px blur.
- At ≤760px the dialog becomes `100vw - 20px` wide and uses `--shape-lg`.

### 6.8 Markdown renderer (`.markdown-render`)
Used for README dialogs and each topic's `doc.md`.
- Body 15px/1.7, display-face headings (500). H1 and H2 carry a bottom hairline.
- Inline code: mono 13px, primary text on surface-container-high, `--shape-xs`.
- Code blocks: surface-container fill, 1px border, `--shape-md`, 20px padding, mono 13.5px; copy button pinned top-right (`.copy-code-btn`).
- Blockquote: 4px primary left border on surface-container-low.
- Tables: full width, 1px borders, header on surface-container, zebra rows on surface-container-low. Wrap in `.table-wrap` / `.table-scroll` for horizontal scroll on narrow screens.
- Links: primary, underlined with 3px offset.
- Math: rendered with KaTeX after sanitization; all HTML passes through DOMPurify.
- Loading: `.md-skeleton` shimmer lines (1.5s loop).

### 6.9 Code card (`.code-card`)
Window-style card for code samples: tri-color dots, mono tab switcher (`.code-tabs`, active tab is a white raised pill), status pill, and copy button; body in mono 13.5px at line-height 1.95.

### 6.10 Snackbar (`.snackbar`)
Bottom-center, 24px from the bottom, `#303036` background, `#F4F3F8` text, `--shape-md`, `--elev-3`, 13.5px/500, leading 18px icon in `#A8C7FA`. Fades and slides in via `.visible`; auto-dismisses after about 2.4s. Region is `role="status"` with `aria-live="polite"` and `aria-atomic="true"`.

### 6.11 Footer
Top 1px outline-variant border, 32px vertical padding, 13px text in variant color, link row with 24px gaps; links turn primary on hover.

### 6.12 Disclosure / table
`<details class="step-details">` with a primary-colored 14px/500 summary and leading icon; tables use `.step-table` with caption, `scope="col"` headers, and mono value cells.

---

## 7. Iconography

- **Library:** Material Symbols Outlined, variable font.
- **Default axes:** `'OPSZ' 24, 'wght' 400, 'FILL' 0, 'GRAD' 0`. Use `FILL 1` only for filled semantics (e.g. the star badge).
- **Sizing:** icons inherit `font-size`; common sizes are 14, 15, 16, 18 (inside buttons), 24 (banner/menu). Container size is `1em` square with hidden overflow so ligature text never shows during load.
- **Loading:** subset by `icon_names=` query in the font URL and `display=block`. When you add an icon, add its name to the URL (alphabetical) on every page that uses it. Missing names render as blank.
- **Accessibility:** every decorative icon carries `aria-hidden="true"`; this includes JS-created icons (snackbar) and live-region icons. An icon that is the only content of a control gets an `aria-label` on the control.
- **Brand marks:** `/logo.svg` (32px in the app bar) and `/favicon.svg`.

---

## 8. Page patterns

### 8.1 Home (`index.html`)
Fixed app bar → hero (eyebrow pill, H1 with one `.accent` phrase, lead, spec chips, actions, doc pills, illustrated hero graphic with avatar hub) → About (code card + four info cards) → Skills (category rows with chips) → Focus (3 cards) → Projects (filter row + grid + README dialog) → Research (cards) → Contact (3 cards) → footer, FAB, snackbar.

### 8.2 Research topic page (`code-view/<topic>/index.html`)
Use this skeleton for every new topic:

1. Skip link, then app bar with `brand-group` (brand + `breadcrumb-pill` "code-view / topic") and nav to the page's own sections.
2. `.topic-hero`: `.eyebrow-badge` ("Personal Research · NN · Subject"), H1 with `.accent`, `.hero-lead`, `.facts-strip` of three `.fact-pill`s.
3. `#interactive-lab` section: `.section-head` + `.lab-card` (controls with `.mode-tabs`, inputs, `.preset-row`, `.result-banner`, `.visual-section` with step cards, optional `<details>` table).
4. `#use-cases` section (`.section-alt`): grid of `.use-case-card`s.
5. `#doc-notes` section: `.doc-shell` with a source badge, "View Raw Markdown" button, and `.markdown-render` fed from the topic's `doc.md`.
6. Footer and snackbar.

Each topic keeps its logic in a pure, testable module (e.g. `wva.js`) and its DOM wiring in `main.js`. Add a `node:test` file under `test/` for any pure logic.

The catalog entry for a new topic goes in `data/research.json` (kept in sync with the fallback in `js/index.js`; `test/` verifies routes and docs exist).

### 8.3 IdeaVault (`idea.html`)
Application shell rather than a scrolling page: fixed app bar with a 40px brand mark, a 280px navigation drawer, and a main editor area; modals (`.modal-sm`, `.modal-md`), toasts (`.toast-success/-error/-info`), and loading states.

### 8.4 Certifications (`certifications.html`)
Sticky top bar, centered hero, search box plus pill filters, and a card grid with provider-logo tiles, badges, track lists, and two actions per card.

---

## 9. Responsive behavior & mobile guide

Desktop-first adjustments are applied with `max-width` media queries so every page—especially `code-view/*` interactive labs—scales cleanly down to `320px` without horizontal page overflow.

### 9.1 Breakpoints

| Breakpoint | Behavior |
|---|---|
| `<= 980px` (home) / `<= 900px` (topic pages) | Home hero collapses to one column with the graphic first (max `480px`); info/focus/contact grids drop to two columns. Topic `.facts-strip`, `.use-cases-grid`, and `.wva-steps-grid` collapse to 1 column; `.wva-prefix-strip` drops to 3 columns; `.resistor-controls-grid` and `.current-limit-inputs` drop to 2 columns; `.breadcrumb-pill` hides. |
| `<= 760px` | Container side padding becomes `20px`; `.nav` links hide and `.nav-mobile` hamburger appears; section padding becomes `64px 0`; `.lab-card` and `.doc-shell` padding drops to `20px`; `.wva-inputs-grid`, `.resistor-controls-grid`, `.current-limit-inputs`, and `.current-limit-result-layout` stack to 1 column; axial resistor bodies shrink proportionally (`min(256px, calc(100% - 28px))`); dialogs become `100vw - 20px`. |
| `<= 540px` | `.brand-name` hides (logo remains); `.mode-tabs` expand to `100%` width with `--shape-lg` radius and wrapping `.mode-tab` buttons; `.wva-prefix-strip` drops to 2 columns; `.result-banner` tightens padding and `.generated-number-box` spans `100%` with wrapped copy actions; `.resistor-stage` tightens padding and band spacing for `320px–360px` viewports; `.recommended-app-link` spans `100%`. |

### 9.2 Mobile responsive rules (especially `code-view`)

1. **Zero horizontal page scroll:** Never let `body` or `main` scroll horizontally. Wide content—Markdown tables (`.table-wrap`), step tables (`.table-scroll`), KaTeX display blocks (`.katex-display`), and code blocks (`pre`)—must scroll inside their own container (`overflow-x: auto`).
2. **Fluid inputs & diagrams:** Flex/grid children that hold inputs or SVG/CSS diagrams (`.lab-input`, `.wva-num-input`, `.resistor-body`, `.current-limit-resistor-body`) must set `min-width: 0` and cap width with `min(..., calc(100% - ...))` so they never push past `320px` containers.
3. **Wrapping segmented controls:** `.mode-tabs` uses `flex-wrap: wrap; max-width: 100%;` so 3- and 4-option groups never clip or force horizontal overflow on narrow phones.
4. **Prevent iOS auto-zoom:** Every text/number `<input>` and `<select>` on mobile (`<= 760px`) must compute to at least `16px` (`font-size: max(1rem, 16px)`).
5. **Touch targets:** Interactive controls are at least `34px` tall in dense chip rows (`.preset-chip`, `.btn-compact`) and `40px–44px` for primary buttons, icon buttons, and form inputs.
6. **Accessible mobile navigation:** When `.mobile-menu` is closed, keep it `visibility: hidden` so closed links are excluded from keyboard focus and screen readers; toggle `aria-expanded` and `aria-label` on `#menuToggle`, and dismiss on `Escape` while returning focus to `#menuToggle`.

---

## 10. Motion

| Token | Value | Use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | Hover, color, border, small state changes |
| `--ease-emph` | `cubic-bezier(.3, 0, 0, 1)` | Larger entrances, reveal-on-scroll, avatar frame, hero float |

Durations:
- State changes (hover, color, border): `.15-.22s`.
- Menu / FAB / snackbar enter and exit: `.18-.25s`.
- Scroll reveal (`.rv` → `.rv.in`): `.6s`, 18px upward travel.
- Decorative loops (hero float 6.5-8.5s, status pulse 2.4s) pause when the hero leaves the viewport (`.hero.is-paused`).

Hover lift is `translateY(-3px)` with `--elev-2`. Keep cards from shifting layout (`transform` only).

Reduced motion: `index.css`, `research.css`, `certifications.css`, and `idea.css` collapse animation, transition, and smooth-scroll durations under `prefers-reduced-motion: reduce`. **Any new page must include that block.**

---

## 11. Accessibility conventions

- **Landmarks:** `header`, `nav` (labelled), `main#main`, `footer`; a skip link as the first focusable element.
- **Focus:** visible 2px primary outline, 2px offset, on all interactive elements. Never remove an outline without replacing it (composite inputs use `:focus-within` on the wrapper).
- **Names:** icon-only buttons have `aria-label`; selects have an `aria-label` that matches the current context (kept in sync from JS when the mode changes).
- **Live regions:** result banners and snackbars use `role="status"` and `aria-live="polite"`. Inputs reference the message with `aria-describedby`; invalid inputs set `aria-invalid="true"`.
- **Groups:** related controls (preset examples, segmented tabs) are labelled groups.
- **Segmented selection controls:** when buttons select a calculator mode rather than switch between linked tab panels, use a labelled `role="group"` and `aria-pressed` on each button. Keep every button in the normal Tab order; optional arrow-key movement may be added consistently. Do not use `role="tab"` unless the page implements the corresponding tab/tabpanel pattern. Actual tabs must implement the expected keyboard and focus behavior.
- **Decorative content:** icons, swatches, separators, and dots are `aria-hidden="true"`.
- **Links that open a new tab:** `target="_blank"` always with `rel="noopener noreferrer"`.
- **Color:** meaning is never carried by color alone.

---

## 12. Rendering and safety rules for UI code

- Insert dynamic text with `textContent` or DOM APIs. Where templated HTML strings are unavoidable, pass every value through `escapeHtml` and every URL through the safe-link validator in `js/utils/security.js`.
- Markdown is sanitized with DOMPurify before insertion; KaTeX output is added after sanitization via placeholder tokens.
- Do not read from or write to browser storage without a guard; storage can be unavailable.
- Card markup for projects and research comes from `js/services/project-renderer.js` and `js/services/research-renderer.js`; change card visuals there and in CSS together, and keep their tests green.

---

## 13. Known deviations and unification plan

These are real differences between stylesheets today. None have been changed by this document. They are listed so unification can be done deliberately, one item at a time, with the canonical value as the target.

### 13.1 Token drift between pages

| Aspect | Canonical (`index.css`, `research.css`) | `idea.css` | `certifications.css` |
|---|---|---|---|
| Page surface | `#FAF9FD` | `#FFFBFE` | `#F8FAFC` (`--bg-page`) |
| Container tiers | `#F4F3F8` / `#EEEDF2` / `#E8E7ED` | `#F7F2FA` / `#F3EDF7` / `#ECE6F0` | `#F1F5F9` / `#E2E8F0` (slate) |
| On-surface | `#1B1B1F` | `#1C1B1F` | `#0F172A` (`--text-main`) |
| Variant text | `#45474E` | `#49454E` | `#475569` (`--text-muted`) |
| Outline / variant | `#767680` / `#C6C5D0` | `#79747E` / `#CAC7D0` | `#CBD5E1` / `#E2E8F0` |
| Error container | `#FCE8E6` (research) | `#F9DEDC` | none |
| On-error container | `#5F1410` (research) | `#410E0B` | none |
| Token naming | `--md-*`, `--shape-*`, `--elev-*` | same | `--bg-*`, `--text-*`, `--primary*`, `--radius-*`, `--shadow-*` |

`idea.css` is near-canonical (M3 baseline neutrals). `certifications.css` is a separate vocabulary and is the largest gap.

### 13.2 Component and behavior drift

| Area | Canonical | Deviation |
|---|---|---|
| Icon font | Material Symbols Outlined | `idea.html` uses **Material Icons Round** (`.material-icons-round`) |
| Base font size | 16px | `idea.css` 14px, `certifications.css` 15px |
| Focus ring | 2px (3px on topic pages) | Topic pages use 3px; others 2px. Pick one (recommend 2px) |
| Card radius | `--shape-xl` (28px) | Certifications cards use 20px |
| Card hover | `translateY(-3px)`, `--elev-2`, primary border | Certifications uses `-4px` and a custom shadow |
| Filter control | 8px-radius chips, active = primary-container | Certifications uses full-pill, active = solid primary |
| Buttons | `.btn-filled/-tonal/-outlined`, 40px | Certifications uses `.btn-primary/-secondary`; `idea.css` adds `.btn-primary`, `.btn-ghost`, `.btn-danger`, `.btn-outlined-blue` |
| App bar | Translucent surface + blur, no border, elevation on scroll | Certifications: sticky white bar with bottom border; IdeaVault: solid bar with bottom border |
| Container width | 1180px (home), 1120px (topics) | Certifications 1240px |
| Reduced motion | Block present in `index.css`, `research.css`, `certifications.css`, `idea.css` | Unified across all pages |
| Fallback font faces | Defined in `index.css`, `research.css` | Missing in `idea.css`, `certifications.css` |
| `[hidden]` rule | `display: none !important` in `index.css`, `research.css`, `certifications.css` | Missing in `idea.css` |
| Semantic tokens | success/error in `research.css` | Not in `index.css` |
| Inline styles | - | A few remain in topic pages (small button sizing, icon size) and should become classes |

### 13.3 Recommended order of unification

1. **Add the missing safety nets** (no visual change): reduced-motion block to `research.css` and `certifications.css`; `[hidden]` rule and fallback font faces everywhere; semantic color tokens to `index.css`.
2. **Extract a shared token file** (for example `css/tokens.css`) holding the canonical `:root` values from section 3-5, imported by every stylesheet before page CSS. Remove the per-file `:root` duplicates. Keep names identical to the current `--md-*` set.
3. **Align IdeaVault neutrals** to the canonical values by dropping its own surface and outline overrides (small, low-risk visual shift).
4. **Migrate certifications** to the canonical tokens: map `--bg-page → --md-surface`, `--bg-surface → --md-surface-container-lowest`, `--text-main → --md-on-surface`, `--text-muted → --md-on-surface-variant`, `--primary → --md-primary`, `--border-color → --md-outline-variant`, `--radius-xl → --shape-xl`/`--shape-lg`, then adopt the shared `.btn` variants and filter chip style.
5. **Unify icon font** in IdeaVault (Material Symbols Outlined) when its markup is next touched.
6. **Move shared components** (app bar, buttons, chips, cards, snackbar, markdown renderer) into a shared component stylesheet once tokens are shared, so there is one implementation of each.
7. **Promote hardcoded colors** in section 3.2 to named tokens.

Each step should be verified visually on all five pages before moving to the next.

---

## 14. Checklist for new pages and components

Before shipping a new page or component:

- [ ] Uses tokens only; no new hex values, radii, or shadows.
- [ ] Display face for headings, body face for text, mono for data and tags.
- [ ] Buttons are pills with the standard variants; actions inside cards use compact heights.
- [ ] Cards use `--shape-xl`, a 1px outline-variant border, and elevation only on hover.
- [ ] Hierarchy follows eyebrow → H2 with `.accent` → subtitle.
- [ ] Layout works at 980/900, 760, and 540px with no horizontal page scroll.
- [ ] Fonts load via the preload + noscript pattern; icon names added to the Symbols URL.
- [ ] Decorative icons are `aria-hidden`; icon-only controls have labels.
- [ ] Focus is visible; results and errors are announced; invalid fields set `aria-invalid`.
- [ ] Reduced-motion block is present.
- [ ] Dynamic content is escaped or built with DOM APIs; external links use `rel="noopener noreferrer"`.
- [ ] Pure logic lives in a testable module with `node:test` coverage; `npm test` passes.
- [ ] Production build succeeds (`vite build`).

---

## 15. Quick token cheat sheet

```css
/* Color */
--md-primary: #0B57D0;        --md-on-primary: #FFFFFF;
--md-primary-container: #D3E3FD;   --md-on-primary-container: #041E49;
--md-secondary-container: #DAE2F9; --md-on-secondary-container: #131C2B;
--md-tertiary-container: #F8D8FC;  --md-on-tertiary-container: #28132E;
--md-surface: #FAF9FD;
--md-surface-container-lowest: #FFFFFF;
--md-surface-container-low: #F4F3F8;
--md-surface-container: #EEEDF2;
--md-surface-container-high: #E8E7ED;
--md-on-surface: #1B1B1F;  --md-on-surface-variant: #45474E;
--md-outline: #767680;     --md-outline-variant: #C6C5D0;

/* Shape */
--shape-xs: 4px; --shape-sm: 8px; --shape-md: 12px;
--shape-lg: 16px; --shape-xl: 28px; --shape-full: 999px;

/* Elevation */
--elev-1: 0 1px 2px rgba(0,0,0,.30), 0 1px 3px 1px rgba(0,0,0,.15);
--elev-2: 0 1px 2px rgba(0,0,0,.30), 0 2px 6px 2px rgba(0,0,0,.15);
--elev-3: 0 1px 3px rgba(0,0,0,.30), 0 4px 8px 3px rgba(0,0,0,.15);

/* Motion */
--ease-standard: cubic-bezier(.2, 0, 0, 1);
--ease-emph: cubic-bezier(.3, 0, 0, 1);

/* Type */
--f-display: 'Google Sans Flex', 'Google Sans Flex Fallback', 'Roboto', 'Roboto Fallback', sans-serif;
--f-body: 'Roboto', 'Roboto Fallback', sans-serif;
--f-mono: 'Roboto Mono', ui-monospace, SFMono-Regular, monospace;
```
