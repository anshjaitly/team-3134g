# Reference Site Structural Audit
**Source:** https://team-3134r.web.app/  
**Purpose:** Identify architectural / technical patterns only. No content, copy, imagery, or branding was copied.

---

## 1. Route Map

| Route | File | `data-page` body attribute |
|-------|------|----------------------------|
| `/` | `index.html` | `home` |
| `/achievements.html` | `achievements.html` | `achievements` |
| `/compete.html` | `compete.html` | `compete` |
| `/notebook.html` | `notebook.html` | `notebook` |
| `/code.html` | `code.html` | `code` |
| `/past-seasons.html` | `past-seasons.html` | `past-seasons` |
| `/about.html` | `about.html` | `about` |

**Router type:** None — plain multi-page HTML. Every page is a separate `.html` file linked with standard `<a href="page.html">` anchors. No SPA router, no hash routing, no client-side navigation.

---

## 2. File Inventory

| File | Role |
|------|------|
| `style.css` | Single shared stylesheet for every page |
| `lang.js` | Language picker modal + Google Translate cookie mechanism |
| `script.js` | All shared UI behaviors + page-specific animations (keyed by `data-page`) |
| `re-config.js` | RobotEvents API JWT token + team number constant (`RE_TOKEN`, `RE_TEAM`, `RE_PROG`) |
| `home-live.js` | Live tournament panel on homepage (polls RobotEvents; hidden when team not competing) |
| `compete-live.js` | Full season stats on compete page (inferred; same API pattern) |

**No npm, no bundler, no build step.** Pure vanilla HTML/CSS/JS static files.

**External script loaded dynamically at runtime:**
- `//translate.google.com/translate_a/element.js` — injected by `lang.js`

---

## 3. Fonts & Icons

- **Font:** `'Segoe UI', system-ui, -apple-system, sans-serif` — system stack, no CDN
- **Icons:** Unicode emoji only — no icon font, no SVG sprite, no Fontawesome
- **No external font CDN** whatsoever

---

## 4. i18n Mechanism

**Pattern:** Google Translate cookie (`googtrans`) + custom UI layer. No JSON locale files.

**Flow:**
1. On first visit (`lang-selected` absent in `localStorage`), a full-screen modal renders after 350 ms showing 12 language options.
2. `applyLang(code)` writes `googtrans=/en/{code}` cookie (cleared for English), saves `preferred-lang` + `lang-selected` to `localStorage`, and reloads.
3. Google Translate's hidden widget (`#gt-wrap`, `display:none`) reads the cookie and translates the DOM automatically.
4. Nav always shows a flag + ISO-code dropdown (`.lang-nav-wrap`) so users can switch at any time.
5. Language preference survives page navigation via cookie + localStorage.

**Languages in modal (12):** English, Español, 中文, Français, Deutsch, 日本語, 한국어, Português, हिन्दी, العربية, Русский, Tiếng Việt.

---

## 5. RobotEvents API Integration

**Base URL:** `https://www.robotevents.com/api/v2`  
**Auth:** `Authorization: Bearer {JWT}` — token in `re-config.js`  
**Team config:** `RE_TEAM = '3134R'`, `RE_PROG = 1` (V5RC)

| Endpoint | Purpose |
|----------|---------|
| `GET /teams?number[]=&program[]=` | Resolve team number → internal team ID |
| `GET /teams/{id}/events` | All events for this team |
| `GET /events/{id}/rankings?team[]=` | Current ranking at a live event |
| `GET /events/{id}/matches?team[]=` | Match schedule + scores |
| `GET /teams/{id}/skills?season[]=` | Skills run scores |

**Pagination:** `page` + `per_page=250` loop until `meta.last_page` reached.

**Live detection:**
```
event.start ≤ now ≤ event.end + 12 hours
```
If a live event is found → show panel. Otherwise → `display:none`.  
**Fallback:** On API error or team-not-found, panel stays hidden; hardcoded placeholder data visible.  
**Auto-refresh:** Re-polls every 2 minutes while panel is visible.

---

## 6. Hosting

Firebase Hosting (inferred from `.web.app` domain).  
**No Firebase SDK**, Firestore, Auth, or Functions — purely static file hosting.  
`firebase.json` + `.firebaserc` scaffold needed; `firebase deploy` to publish.

---

## 7. Navigation Behavior

| Behavior | Implementation |
|----------|----------------|
| Sticky nav | `position: sticky; top: 0; z-index: 100` |
| Active link | `class="active"` set statically on the `<a>` for each page — not computed |
| Mobile menu | Hamburger button: `onclick="this.closest('nav').classList.toggle('open')"` |
| Scroll restoration | Browser default (full page loads, no SPA) |
| No scroll-spy | Active state is static per page |

---

## 8. Shared Page Shell (every page)

```html
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{Page} — {Team Name}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body data-page="{page-id}">
  <nav>…</nav>
  <div class="color-strip"><!-- 6 div children --></div>
  <!-- page content -->
  <div class="color-strip"><!-- reversed --></div>
  <footer>…</footer>
  <script src="lang.js"></script>
  <script src="script.js"></script>
  <script src="re-config.js"></script>
  <!-- page-specific script if needed -->
</body>
</html>
```

Nav HTML is **duplicated verbatim** on every page (no server-side includes, no JS-injected partials).

---

## 9. CSS Architecture

- Single `style.css`, no preprocessor
- CSS custom properties on `:root` for color tokens
- `data-page` body attribute used by **JS only** (not CSS)
- `body.js-loaded` class added by `script.js` after DOMContentLoaded (for no-JS fallback)
- Page-specific CSS classes applied by `script.js` at runtime (e.g., `achievements-bg`, `about-bg`, `notebook-bg`)

---

## 10. UI Patterns Inventory

| Pattern | Implementation |
|---------|----------------|
| Scroll progress bar | `div.scroll-progress` prepended to `<body>`; width driven by `scroll` event |
| Button ripple | `.ripple` span injected on click, removed after 700 ms |
| 3D card tilt | `mousemove` → `rotateX/rotateY` on `.card`; reset on `mouseleave` |
| Scroll-reveal | `IntersectionObserver` (threshold 0.08, rootMargin -30px); directions: up/left/right/flip |
| Hero particles | 30 floating `div.particle` elements; CSS `@keyframes floatUp` |
| Typewriter | Character-by-character DOM injection with `span.typewriter-cursor` |
| Counter animation | `requestAnimationFrame` ramp from 0 to `data-target` on intersect |
| Matrix canvas | `<canvas>` appended to `<body>` on `data-page="code"` page |
| Achievement ticker | CSS `@keyframes` marquee on `.ticker-track`; pauses on hover |
| Color strip divider | `.color-strip` with 6 gradient children — top and bottom of pages |
| Language modal | Full-screen overlay; `lang-modal-visible` class triggers CSS `opacity` transition |

---

## 11. What Is NOT in the Reference

- No service worker / PWA / `manifest.json`
- No `sitemap.xml`
- No analytics (GA, Plausible, Umami, etc.)
- No CI/CD config
- No `package.json` / `node_modules`
- No server-side rendering
- No rate-limit retry logic (silent failure)
- No dark/light theme toggle in the reference

---

## Decisions for 3134G Build

| Decision | Rationale |
|----------|-----------|
| Vanilla multi-page HTML (no framework) | Matches reference exactly; zero build tooling overhead |
| `data-page` body attribute | Same dispatch pattern for page-specific animations |
| Google Translate cookie i18n | Matches reference; no locale JSON files needed |
| RobotEvents live data | Reference uses it; wired for team `3134G`, program `1` (V5RC) |
| Firebase Hosting scaffold | Reference hosts on Firebase; `firebase.json` + `.firebaserc` included |
| `robot.html` instead of `code.html` | 3134G has robot-tab panels feature; robot page suits better |
| Red+black+silver theme | 3134G Gearshift identity; no yellow/blue from reference palette |
| Theme toggle preserved | 3134G-specific feature not present in reference; kept in `script.js` |
