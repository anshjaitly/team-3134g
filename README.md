# Team 3134G Gearshift — Website

VEX V5RC High School Robotics · Override 2026–27  
**Build. Code. Compete. Repeat.**

---

## Quick Start

No build step. Open `index.html` directly in any browser:

```bash
# Option 1 — open directly
open index.html            # macOS
start index.html           # Windows

# Option 2 — local server (avoids CORS issues with the RobotEvents API)
python3 -m http.server 8080
# then visit http://localhost:8080
```

---

## File Structure

```
team-3134g/
├── index.html          # Home — hero, live panel, game overview
├── achievements.html   # Awards table, tournament results, skills bests
├── compete.html        # Season record, skills chart, event history
├── notebook.html       # Engineering notebook entries
├── robot.html          # Robot specs, 5-tab subsystem detail
├── past-seasons.html   # Previous season recaps
├── about.html          # Roster, sponsors, contact
│
├── style.css           # All styles — shared across every page
├── lang.js             # Language picker modal + Google Translate
├── script.js           # All UI behaviors + page-specific animations
├── re-config.js        # RobotEvents API token + team number
├── home-live.js        # Live event panel (homepage)
├── compete-live.js     # Full season stats (compete page)
│
├── firebase.json       # Firebase Hosting config
├── .firebaserc         # Firebase project ID
├── reference-audit.md  # Structural audit of reference site
├── CHANGES.md          # What changed and why
└── README.md           # This file
```

---

## Setting Up Live Data (RobotEvents API)

1. Go to [robotevents.com](https://www.robotevents.com) → sign in → **My Account → API Tokens**
2. Generate a new token
3. Open `re-config.js` and replace the placeholder:

```js
const RE_TOKEN = 'YOUR_ROBOTEVENTS_API_TOKEN_HERE';  // ← paste here
const RE_TEAM  = '3134G';  // your team number
const RE_PROG  = 1;        // 1 = V5RC
```

Once the token is set:
- **Homepage** will automatically show a live match panel when 3134G is actively competing at an event
- **Compete page** will load season W/L records, skills scores, and event-by-event history

If the token is missing or the API is unreachable, all pages fall back to the hardcoded placeholder data silently.

---

## How to Add a New Tournament Result

### Quick method — hardcoded
Open `achievements.html` and add a row to the tournament results table:

```html
<tr>
  <td><strong>Tournament Name</strong></td>
  <td>City, State</td>
  <td>#3</td>
  <td>7W–2L–0T</td>
  <td>115 combined</td>
  <td><span class="season-tag">Override 2026–27</span></td>
</tr>
```

Also update the highlight blocks at the top of `achievements.html` if this is a notable placement.

### Automatic method
Set `RE_TOKEN` in `re-config.js` — `compete-live.js` will pull all results automatically from RobotEvents.

---

## How to Add a Notebook Entry

Open `notebook.html` and copy this template inside `.notebook-entries`:

```html
<div class="notebook-page">
  <div class="notebook-entry-date">Override 2026–27 · Week N</div>
  <div class="notebook-entry-title">Your Entry Title</div>
  <div class="notebook-entry-body">
    Your entry text here. Describe the decision, test, or reflection in detail.
  </div>
  <div class="notebook-entry-tags">
    <span class="notebook-tag">Tag 1</span>
    <span class="notebook-tag">Tag 2</span>
  </div>
</div>
```

Add entries in reverse-chronological order (newest first).

---

## How to Update the Roster

Open `about.html` and edit the `.member-grid` section. Each member card:

```html
<div class="member-card">
  <div class="member-avatar">👤</div>   <!-- or <img src="photo.jpg"> -->
  <div class="member-name">Full Name</div>
  <div class="member-role">Role</div>
  <div class="member-grade">Grade — School Name</div>
  <div class="member-bio">One or two sentences about them.</div>
</div>
```

---

## How to Deploy (Firebase Hosting)

```bash
# 1. Install Firebase CLI (once)
npm install -g firebase-tools

# 2. Log in
firebase login

# 3. Update .firebaserc with your Firebase project ID
#    (create a project at console.firebase.google.com if needed)

# 4. Deploy
firebase deploy
```

Your site will be live at `https://YOUR-PROJECT-ID.web.app`.

---

## How to Add a New Page

1. Copy an existing inner page (e.g., `about.html`) as your starting point
2. Update `data-page="your-page-id"` on `<body>`
3. Update `class="active"` on the correct nav link
4. Add your content inside `.section` blocks
5. Add the new `data-page` block to `script.js` for page-specific animations
6. Link it from the nav on **all 7 existing pages**

---

## i18n / Language Selector

Language selection uses Google Translate's cookie mechanism (set by `lang.js`). No locale JSON files — all source text stays English in the HTML; Google Translate handles the rest.

- First visit: full-screen modal with 12-language grid
- After selection: flag + code dropdown in the top-right nav
- To reset: `localStorage.removeItem('lang-selected')` in the browser console

---

## Theme Toggle

The ☀️/🌙 button in the nav switches between dark (default) and light modes. Preference is saved in `localStorage`. To adjust light-mode colors, edit the `body.light-mode` block in `style.css`.

---

## Updating the Skills Chart (manual)

If not using the RobotEvents API, update the `data-target` attribute and the `data-pct` on skill bars in `compete.html`:

```html
<!-- Bar fill percentage (0–100) -->
<div class="skills-bar-fill" id="bar-auto" data-pct="45"></div>

<!-- Displayed value -->
<span id="val-auto">90</span>
```

The bar animates to `data-pct` width when it scrolls into view.
