# CHANGES.md
_Maps every structural change back to a finding in reference-audit.md_

---

## 1. Multi-Page Routing → Separate HTML files

**Audit finding:** §1 (Route Map) — reference uses plain multi-page HTML; no SPA router.

**Change:** Created 7 separate `.html` files instead of a single-page scroll:

| File | `data-page` | Description |
|------|-------------|-------------|
| `index.html` | `home` | Hero, ticker, live panel, season highlights, Explore section, game overview |
| `achievements.html` | `achievements` | Awards table, tournament results, skills bests |
| `compete.html` | `compete` | Season record, skills chart, event history |
| `notebook.html` | `notebook` | Engineering notebook entries, design decision cards |
| `robot.html` | `robot` | Robot overview, 5-tab subsystem detail, spec table |
| `past-seasons.html` | `past-seasons` | Season cards with records, stat blocks, lessons learned |
| `about.html` | `about` | Roster, mission cards, sponsor grid, contact |

**Why:** Matches the reference's architecture exactly. No build tooling needed; every page is self-contained and opens directly in a browser.

---

## 2. Shared CSS → style.css

**Audit finding:** §2 (File Inventory) — single `style.css` for all pages; no preprocessor.

**Change:** Created `style.css` with CSS custom properties on `:root` covering the full 3134G red+black+silver/chrome metallic palette. All component classes from the reference pattern inventory (§10) are implemented: scroll progress, cards, tables, achievement blocks, feature rows, game facts, live panel, ticker, lang modal, member cards, notebook entries, robot tabs, skills chart, stat blocks, sponsor grid.

**What differs from reference:** Color palette is red/black/silver/chrome — no yellow or blue. Added `.strip-silver`, `.strip-chrome`, `.strip-rs` (red→silver gradient) for the color strip dividers. Added `.spec-table`, `.tab-btn`/`.tab-panel`, `.skills-bar-*`, `.notebook-*`, `.sponsor-card`, `.season-card` for 3134G-specific features.

---

## 3. i18n → lang.js (Google Translate cookie mechanism)

**Audit finding:** §4 (i18n Mechanism) — Google Translate cookie + custom UI; no locale JSON files.

**Change:** `lang.js` is a direct structural adaptation of the reference's pattern:
- First-visit modal with 12-language grid
- `applyLang(code)` sets `googtrans` cookie + reloads
- Nav flag+code dropdown (`#lang-selector` slot, identical placement)
- `localStorage` keys: `preferred-lang`, `lang-selected`

**What differs:** Modal logo shows `3134G` instead of `3134R`. No other content changes.

---

## 4. RobotEvents Live Data → re-config.js + home-live.js + compete-live.js

**Audit finding:** §5 (RobotEvents API Integration) — JWT token in `re-config.js`; live panel on homepage; full stats on compete page.

**Changes:**
- `re-config.js`: `RE_TEAM = '3134G'`, `RE_PROG = 1`. Token is a placeholder; user must supply their own from robotevents.com.
- `home-live.js`: Identical API logic to reference (team ID resolution → live event detection → parallel ranking/matches/skills fetch → match table render). Gracefully hidden when token is missing or no live event found.
- `compete-live.js`: New file. Fetches all season events, calculates cumulative W/L/T, animates skills chart bars, populates event history table.

**Fallback:** All three files check for missing/placeholder tokens and exit silently, leaving hardcoded placeholder HTML visible.

---

## 5. Shared UI Behaviors → script.js

**Audit finding:** §10 (UI Patterns Inventory) — all behaviors in one `script.js`, dispatched by `body[data-page]`.

**Changes:** `script.js` implements all reference patterns:
- Scroll progress bar
- Button ripple
- 3D card tilt (mousemove rotateX/rotateY)
- Scroll-reveal with IntersectionObserver (up/left/right/flip directions)
- Hero particles (30 floating divs, red/silver palette)
- Typewriter on hero subtitle
- Counter animation (`data-target` attribute)

**3134G additions (not in reference):**
- **Theme toggle** (`#theme-toggle` button, `body.light-mode` class) — preserved from original 3134G feature set
- **Robot tab panels** (`data-page="robot"`) — `.tab-btn` click handler shows/hides `.tab-panel` children
- **Skills bar animation** (`data-page="compete"`) — IntersectionObserver triggers `.skills-bar-fill` width transitions
- **Matrix canvas** repurposed for `data-page="robot"` (red/silver chars instead of red/yellow)

---

## 6. Firebase Hosting Scaffold

**Audit finding:** §6 (Hosting) — reference hosts on Firebase; `.web.app` domain.

**Change:** Added `firebase.json` + `.firebaserc` with:
- `public: "."` — serves from project root
- `cleanUrls: true` — allows `/achievements` in addition to `/achievements.html`
- Cache headers: HTML no-cache, JS/CSS 1-hour browser / 1-day CDN
- Markdown/config files excluded from deploy

**To deploy:** `npm install -g firebase-tools && firebase login && firebase deploy`

---

## 7. Color Strip Divider

**Audit finding:** §10 — `.color-strip` with 6 gradient children used top and bottom of every page.

**Change:** Replaced the reference's VEX game-pin color sequence (yellow/blue) with 3134G's metallic sequence: `blk → red-dk → red → red-to-silver → silver → chrome`. Reversed at page bottom.

---

## 8. nav + `data-page` Pattern

**Audit finding:** §7 (Navigation) + §8 (Shared Page Shell) — nav duplicated verbatim on every page; `data-page` on `<body>`.

**Change:** Nav HTML is repeated on all 7 pages with the correct `class="active"` on the current page link. `data-page` set appropriately on each `<body>`. No change to the pattern itself.

---

## Features Preserved from Original 3134G Site

| Feature | How preserved |
|---------|---------------|
| Theme toggle (dark/light) | `#theme-toggle` button in nav; `script.js` handles toggle + `localStorage` |
| Scroll-reveal animations | `IntersectionObserver` in `script.js`, same as reference |
| Robot tab panels | `tab-btn` / `tab-panel` in `robot.html` + `script.js` `data-page="robot"` block |
| Animated skills chart | `.skills-bar-fill` CSS transitions triggered by IntersectionObserver in `compete.html` |
| Mobile menu | Hamburger `onclick` toggles `nav.open` class, `max-height` CSS transition |
| Red + black metallic theme | `--red`, `--black`, `--silver`, `--chrome` CSS vars throughout |
