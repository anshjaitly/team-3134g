// script.js — Shared UI behaviors + page-specific animations
// Pattern from reference-audit.md §10 (UI Patterns Inventory)
// Keyed by body[data-page] for page-specific logic

// ── BOOT SEQUENCE (once per browser session) ──────────────────────────────────
if (!sessionStorage.getItem('booted')) {
  sessionStorage.setItem('booted', '1');
  const bs = document.createElement('div');
  bs.id = 'boot-screen';
  const LINES = [
    { t: '> TEAM 3134G · GEARSHIFT · VEX V5RC',      cls: 'bl-dim' },
    { t: '> SEASON: OVERRIDE 2026-27',                 cls: 'bl-dim' },
    { t: '> INITIALIZING...',                           cls: '' },
    { t: '  [██████████] DRIVETRAIN    OK',             cls: 'bl-ok' },
    { t: '  [██████████] INTAKE        OK',             cls: 'bl-ok' },
    { t: '  [██████████] AUTONOMOUS    OK',             cls: 'bl-ok' },
    { t: '  [██████████] WEBSITE       OK',             cls: 'bl-ok' },
    { t: '> BUILD. CODE. COMPETE. REPEAT.',             cls: '' },
  ];
  bs.innerHTML = `<div class="boot-lines">${LINES.map(l=>`<div class="boot-line ${l.cls}">${l.t}</div>`).join('')}<span class="boot-cursor"></span></div>`;
  document.documentElement.appendChild(bs);
  let i = 0;
  const els = bs.querySelectorAll('.boot-line');
  const iv = setInterval(() => {
    if (i < els.length) { els[i++].classList.add('bl-show'); }
    else {
      clearInterval(iv);
      setTimeout(() => {
        bs.classList.add('boot-out');
        setTimeout(() => bs.remove(), 480);
      }, 320);
    }
  }, 110);
}

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  document.body.classList.add('js-loaded');
  const toReveal = [];

  // ── SCROLL PROGRESS BAR ────────────────────────────────────────────
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.prepend(bar);
  window.addEventListener('scroll', () => {
    const pct = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
    bar.style.width = `${pct * 100}%`;
  }, { passive: true });

  // ── BACK TO TOP BUTTON ─────────────────────────────────────────
  const btt = document.createElement('button');
  btt.id = 'back-to-top';
  btt.setAttribute('aria-label', 'Back to top');
  btt.textContent = '⚙️';
  document.body.appendChild(btt);
  window.addEventListener('scroll', () => {
    btt.classList.toggle('btt-visible', window.scrollY > 400);
  }, { passive: true });
  btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ── PAGE TRANSITION (fade-out on nav click) ─────────────────────
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto')) return;
    a.addEventListener('click', e => {
      e.preventDefault();
      document.body.classList.add('page-exit');
      setTimeout(() => { window.location.href = href; }, 200);
    });
  });

  // ── CURSOR PARTICLE TRAIL ───────────────────────────────────────
  const colors = ['var(--red)','var(--red-bright)','var(--silver)','var(--chrome)'];
  let lastX = 0, lastY = 0;
  document.addEventListener('mousemove', e => {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    if (dx * dx + dy * dy < 120) return; // throttle
    lastX = e.clientX; lastY = e.clientY;
    const p = document.createElement('div');
    p.className = 'cursor-particle';
    const sz = 3 + Math.random() * 4;
    p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${sz}px;height:${sz}px;background:${colors[Math.floor(Math.random()*colors.length)]};`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 680);
  });

  // ── SMOOTH THEME TRANSITION (enable after first render) ────────────
  setTimeout(() => document.body.classList.add('theme-ready'), 400);

  // ── UNIVERSAL STAT COUNTERS (all pages) ─────────────────────────────
  const anyCounters = document.querySelectorAll('[data-target]');
  if (anyCounters.length) {
    const anyCountObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseFloat(el.dataset.target);
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        let cur = 0;
        const step = target / (900 / 16);
        const tick = () => {
          cur = Math.min(cur + step, target);
          el.textContent = prefix + Math.floor(cur) + suffix;
          if (cur < target) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        anyCountObs.unobserve(el);
      });
    }, { threshold: 0.4 });
    anyCounters.forEach(el => anyCountObs.observe(el));
  }

  // ── KEYBOARD SHORTCUTS ───────────────────────────────────────────────
  const SC_ROUTES = { h:'index.html', a:'achievements.html', c:'compete.html',
                      n:'notebook.html', r:'robot.html', p:'past-seasons.html', t:'about.html' };
  let scOverlay = null;
  function buildShortcutsOverlay() {
    if (scOverlay) return;
    scOverlay = document.createElement('div');
    scOverlay.className = 'sc-overlay';
    scOverlay.innerHTML = `
      <div class="sc-box">
        <div class="sc-title">⌨️ Keyboard Shortcuts</div>
        <div class="sc-group-label">Navigation — press G then the key</div>
        ${[['G H','Home'],['G A','Achievements'],['G C','Compete'],['G N','Notebook'],
           ['G R','Robot'],['G P','Past Seasons'],['G T','About (Team)']].map(([k,d]) =>
          `<div class="sc-row"><div class="sc-keys">${k.split(' ').map(x=>`<span class="sc-key">${x}</span>`).join('')}</div><span class="sc-desc">${d}</span></div>`
        ).join('')}
        <div class="sc-group-label">Actions</div>
        ${[['T','Toggle dark / light mode'],['↑','Scroll to top'],['?','Open this menu'],['Esc','Close overlay']].map(([k,d]) =>
          `<div class="sc-row"><div class="sc-keys"><span class="sc-key">${k}</span></div><span class="sc-desc">${d}</span></div>`
        ).join('')}
        <div class="sc-close-hint">Press <strong>Esc</strong> or click outside to close</div>
      </div>`;
    document.body.appendChild(scOverlay);
    scOverlay.addEventListener('click', e => { if (e.target === scOverlay) closeShortcuts(); });
  }
  function openShortcuts()  { buildShortcutsOverlay(); requestAnimationFrame(() => scOverlay.classList.add('sc-open')); }
  function closeShortcuts() { if (scOverlay) scOverlay.classList.remove('sc-open'); }

  let gPressed = false, gTimer = null;
  document.addEventListener('keydown', e => {
    // Don't fire inside inputs/textareas
    if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();

    if (k === 'escape') { closeShortcuts(); return; }
    if (k === '?') { openShortcuts(); return; }
    if (k === 't' && !gPressed) {
      document.getElementById('theme-toggle')?.click();
      return;
    }
    if (k === 'arrowup') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }

    // G + key navigation
    if (k === 'g') {
      gPressed = true;
      clearTimeout(gTimer);
      gTimer = setTimeout(() => { gPressed = false; }, 1000);
      return;
    }
    if (gPressed && SC_ROUTES[k]) {
      gPressed = false;
      clearTimeout(gTimer);
      document.body.classList.add('page-exit');
      setTimeout(() => { window.location.href = SC_ROUTES[k]; }, 200);
    }
  });

  // ── MOBILE NAV AUTO-CLOSE ───────────────────────────────────────────
  const nav = document.querySelector('nav');
  if (nav) {
    document.querySelectorAll('.nav-links a').forEach(link => {
      link.addEventListener('click', () => nav.classList.remove('open'));
    });
    // Close on outside click
    document.addEventListener('click', e => {
      if (nav.classList.contains('open') && !nav.contains(e.target)) {
        nav.classList.remove('open');
      }
    });
  }

  // ── THEME TOGGLE ────────────────────────────────────────────────────
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    const saved = localStorage.getItem('theme') || 'dark';
    if (saved === 'light') document.body.classList.add('light-mode');
    themeBtn.textContent = saved === 'light' ? '🌙' : '☀️';
    themeBtn.addEventListener('click', () => {
      const isLight = document.body.classList.toggle('light-mode');
      localStorage.setItem('theme', isLight ? 'light' : 'dark');
      themeBtn.textContent = isLight ? '🌙' : '☀️';
    });
  }

  // ── BUTTON RIPPLE ───────────────────────────────────────────────────
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const r   = btn.getBoundingClientRect();
      const rip = document.createElement('span');
      rip.className = 'ripple';
      const size = Math.max(r.width, r.height);
      rip.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size/2}px;top:${e.clientY - r.top - size/2}px`;
      btn.appendChild(rip);
      setTimeout(() => rip.remove(), 700);
    });
  });

  // ── 3D CARD TILT ────────────────────────────────────────────────────
  document.querySelectorAll('.card, .achievement-block').forEach(card => {
    card.addEventListener('mousemove', e => {
      if (card.classList.contains('flip-card')) return; // skip tilt on flip cards
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width  / 2) / r.width;
      const y = (e.clientY - r.top  - r.height / 2) / r.height;
      card.style.transform  = `perspective(700px) rotateX(${-y*12}deg) rotateY(${x*12}deg) translateZ(16px)`;
      card.style.boxShadow  = `${-x*16}px ${(-y*16)+16}px 36px rgba(204,0,0,0.18)`;
      card.style.transition = 'transform 0.04s, box-shadow 0.04s, border-color 0.2s';
    });
    card.addEventListener('mouseleave', () => {
      if (card.classList.contains('flip-card')) return;
      card.style.transform  = '';
      card.style.boxShadow  = '';
      card.style.transition = 'transform 0.5s ease, border-color 0.2s, box-shadow 0.5s';
    });
  });

  // ── SCROLL-REVEAL HELPERS ───────────────────────────────────────────
  function hide(el, dir, idx = 0) {
    const d = `${idx * 0.055}s`;
    el.style.opacity    = '0';
    if (dir === 'left')  el.style.transform = 'translateX(-42px)';
    if (dir === 'right') el.style.transform = 'translateX(42px)';
    if (dir === 'up')    el.style.transform = 'translateY(26px)';
    if (dir === 'flip')  el.style.transform = 'perspective(600px) rotateY(80deg) scale(0.94)';
    el.style.transition = `opacity 0.55s ease ${d}, transform 0.65s cubic-bezier(0.22,1,0.36,1) ${d}`;
    toReveal.push(el);
  }

  function startObserver() {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.style.opacity   = '1';
        el.style.transform = 'none';
        setTimeout(() => ['opacity','transform','transition'].forEach(p => el.style.removeProperty(p)), 950);
        obs.unobserve(el);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    toReveal.forEach(el => obs.observe(el));
  }

  // ══════════════════════════════════════════════════════════════════
  //  HOME
  // ══════════════════════════════════════════════════════════════════
  if (page === 'home') {

    // Hero entrance: team number rotates in → Gearshift slides in
    const teamNum    = document.querySelector('.hero h1 .team-num');
    const teamLetter = document.querySelector('.hero h1 .team-letter');

    if (teamNum) {
      teamNum.style.cssText = 'display:inline-block;opacity:0;transform:perspective(600px) rotateY(-80deg) translateX(-30px) translateZ(40px);transition:opacity 0.7s ease 0.15s,transform 0.9s cubic-bezier(0.22,1,0.36,1) 0.15s';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        teamNum.style.opacity   = '1';
        teamNum.style.transform = 'none';
      }));
    }
    if (teamLetter) {
      teamLetter.style.cssText = 'display:inline-block;opacity:0;transform:perspective(600px) rotateY(70deg) translateX(30px) translateZ(30px);transition:opacity 0.7s ease 0.75s,transform 0.9s cubic-bezier(0.22,1,0.36,1) 0.75s';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        teamLetter.style.opacity   = '1';
        teamLetter.style.transform = 'none';
      }));
    }

    // Floating particles in hero
    const hero = document.querySelector('.hero');
    if (hero) {
      const wrap   = document.createElement('div');
      wrap.className = 'hero-particles';
      hero.appendChild(wrap);
      const colors = ['var(--red)', 'var(--red-bright)', 'var(--silver)'];
      for (let i = 0; i < 30; i++) {
        const p  = document.createElement('div');
        p.className = 'particle';
        const sz = 1 + Math.random() * 2.5;
        Object.assign(p.style, {
          left:              `${Math.random() * 100}%`,
          animationDelay:    `${Math.random() * 8}s`,
          animationDuration: `${6 + Math.random() * 6}s`,
          background:        colors[i % colors.length],
          width:             `${sz}px`,
          height:            `${sz}px`,
        });
        wrap.appendChild(p);
      }
    }

    // Typewriter on hero subtitle
    const sub = document.querySelector('.hero-sub');
    if (sub) {
      const text = sub.textContent.trim();
      sub.textContent = '';
      const cur = document.createElement('span');
      cur.className = 'typewriter-cursor';
      let i = 0;
      const type = () => {
        if (i === 0) { sub.style.opacity = '1'; sub.appendChild(cur); }
        if (i < text.length) {
          sub.insertBefore(document.createTextNode(text[i++]), cur);
          setTimeout(type, 26);
        } else {
          setTimeout(() => cur.remove(), 1500);
        }
      };
      setTimeout(type, 1000);
    }

    // ── COUNTDOWN TIMER ─────────────────────────────────────────────
    // Set NEXT_EVENT_DATE to your next competition date/time
    const NEXT_EVENT_DATE  = new Date('2026-09-12T08:00:00');
    const NEXT_EVENT_LABEL = 'Season Kickoff — Override 2026–27';
    const cdEl  = document.getElementById('hero-countdown');
    const cdLbl = document.getElementById('cd-event-label');
    const cdD   = document.getElementById('cd-days');
    const cdH   = document.getElementById('cd-hours');
    const cdM   = document.getElementById('cd-mins');
    const cdS   = document.getElementById('cd-secs');

    if (cdEl && cdD) {
      if (cdLbl) cdLbl.textContent = NEXT_EVENT_LABEL;
      const updateCountdown = () => {
        const diff = NEXT_EVENT_DATE - new Date();
        if (diff <= 0) {
          cdEl.style.display = 'none';
          return;
        }
        const days  = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const mins  = Math.floor((diff % 3600000)  / 60000);
        const secs  = Math.floor((diff % 60000)    / 1000);
        cdD.textContent = String(days).padStart(2, '0');
        cdH.textContent = String(hours).padStart(2, '0');
        cdM.textContent = String(mins).padStart(2, '0');
        cdS.textContent = String(secs).padStart(2, '0');
      };
      updateCountdown();
      setInterval(updateCountdown, 1000);
    }

    // ── SCROLL INDICATOR (hide after first scroll) ───────────────────
    const scrollInd = document.getElementById('scroll-indicator');
    if (scrollInd) {
      const hideScrollInd = () => {
        scrollInd.style.opacity    = '0';
        scrollInd.style.transform  = 'translateX(-50%) translateY(12px)';
        scrollInd.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        setTimeout(() => scrollInd.remove(), 450);
        window.removeEventListener('scroll', hideScrollInd);
      };
      window.addEventListener('scroll', hideScrollInd, { passive: true, once: true });
    }

    // Counter animations
    const counters = document.querySelectorAll('.stat-num[data-target]');
    const counterObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el     = entry.target;
        const target = parseInt(el.dataset.target);
        const prefix = el.dataset.prefix || '';
        let current  = 0;
        const step   = target / (1000 / 16);
        const tick   = () => {
          current = Math.min(current + step, target);
          el.textContent = prefix + Math.floor(current);
          if (current < target) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        counterObs.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(el => counterObs.observe(el));

    // ── ANIMATED GAME FIELD DIAGRAM ────────────────────────────
    (function buildField() {
      const wrap = document.getElementById('field-diagram');
      if (!wrap) return;
      // Helper: point on axis i at ratio r, center cx,cy, radius R, n axes
      const W = 360, H = 360, CX = W/2, CY = H/2;
      // SVG elements
      const pins = [
        // Red alliance pins (left zone)
        [48,90],[48,150],[48,210],[48,270],[72,180],[72,120],[72,240],
        // Center pins
        [120,120],[120,180],[120,240],[180,90],[180,270],[240,120],[240,180],[240,240],
        // Right/opp pins
        [312,90],[312,150],[312,210],[312,270],[288,180],
      ];
      let pinsSVG = pins.map(([x,y], i) => {
        const isRed = x < 130;
        const fill  = isRed ? 'rgba(204,0,0,0.75)' : 'rgba(160,160,160,0.5)';
        const delay = (i * 0.07).toFixed(2);
        return `<circle class="field-pin" cx="${x}" cy="${y}" r="4" fill="${fill}" style="animation-delay:${delay}s;opacity:0"/>`;
      }).join('');

      const svg = `<svg viewBox="0 0 ${W} ${H}" class="field-svg" xmlns="http://www.w3.org/2000/svg">
        <!-- Field bg -->
        <rect width="${W}" height="${H}" fill="#090909" rx="6"/>
        <!-- Midfield zone -->
        <rect x="148" y="0" width="64" height="${H}" fill="rgba(255,255,255,0.018)" rx="0"/>
        <!-- Red alliance zone -->
        <rect x="0" y="0" width="68" height="${H}" fill="rgba(204,0,0,0.055)"/>
        <!-- Opp alliance zone -->
        <rect x="${W-68}" y="0" width="68" height="${H}" fill="rgba(130,130,130,0.04)"/>
        <!-- Grid lines -->
        <line x1="${CX}" y1="0" x2="${CX}" y2="${H}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
        <line x1="0" y1="${CY}" x2="${W}" y2="${CY}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
        <!-- Alliance goals (red side) -->
        <rect x="8" y="88" width="38" height="28" rx="4" fill="rgba(204,0,0,0.35)" stroke="rgba(204,0,0,0.7)" stroke-width="1.5"/>
        <rect x="8" y="244" width="38" height="28" rx="4" fill="rgba(204,0,0,0.35)" stroke="rgba(204,0,0,0.7)" stroke-width="1.5"/>
        <!-- Alliance goals (opp side) -->
        <rect x="314" y="88" width="38" height="28" rx="4" fill="rgba(110,110,110,0.3)" stroke="rgba(160,160,160,0.5)" stroke-width="1.5"/>
        <rect x="314" y="244" width="38" height="28" rx="4" fill="rgba(110,110,110,0.3)" stroke="rgba(160,160,160,0.5)" stroke-width="1.5"/>
        <!-- Neutral short goals (4 quadrant circles) -->
        <circle cx="104" cy="104" r="13" fill="rgba(255,210,50,0.15)" stroke="rgba(255,210,50,0.55)" stroke-width="1.5"/>
        <circle cx="256" cy="104" r="13" fill="rgba(255,210,50,0.15)" stroke="rgba(255,210,50,0.55)" stroke-width="1.5"/>
        <circle cx="104" cy="256" r="13" fill="rgba(255,210,50,0.15)" stroke="rgba(255,210,50,0.55)" stroke-width="1.5"/>
        <circle cx="256" cy="256" r="13" fill="rgba(255,210,50,0.15)" stroke="rgba(255,210,50,0.55)" stroke-width="1.5"/>
        <!-- Tall center goal -->
        <circle cx="${CX}" cy="${CY}" r="19" fill="rgba(255,210,50,0.22)" stroke="rgba(255,210,50,0.85)" stroke-width="2"/>
        <text x="${CX}" y="${CY+1}" text-anchor="middle" dominant-baseline="middle" fill="rgba(255,210,50,0.7)" font-size="8" font-family="monospace">GOAL</text>
        <!-- Toggles (T) -->
        ${[[62,62],[298,62],[62,298],[298,298]].map(([x,y])=>
          `<rect x="${x-11}" y="${y-11}" width="22" height="22" rx="3" fill="rgba(50,200,100,0.18)" stroke="rgba(50,200,100,0.6)" stroke-width="1.5"/>
           <text x="${x}" y="${y+1}" text-anchor="middle" dominant-baseline="middle" fill="rgba(50,200,100,0.9)" font-size="9" font-family="monospace" font-weight="bold">T</text>`
        ).join('')}
        <!-- Pins -->
        ${pinsSVG}
        <!-- Border -->
        <rect x="1" y="1" width="${W-2}" height="${H-2}" fill="none" stroke="rgba(204,0,0,0.3)" stroke-width="1.5" rx="5"/>
        <!-- Labels -->
        <text x="34" y="${CY}" text-anchor="middle" fill="rgba(204,0,0,0.5)" font-size="8" font-family="monospace" writing-mode="tb">RED ALLIANCE</text>
        <text x="${W-34}" y="${CY}" text-anchor="middle" fill="rgba(160,160,160,0.35)" font-size="8" font-family="monospace" writing-mode="tb">OPP ALLIANCE</text>
      </svg>`;
      wrap.innerHTML = svg + `
        <div class="field-legend">
          <span><span class="fl-dot" style="background:rgba(204,0,0,0.75)"></span> Red pin</span>
          <span><span class="fl-dot" style="background:rgba(160,160,160,0.5)"></span> Neutral pin</span>
          <span><span class="fl-dot" style="background:rgba(255,210,50,0.7);border-radius:0"></span> Goal</span>
          <span><span class="fl-dot" style="background:rgba(50,200,100,0.6);border-radius:2px"></span> Toggle</span>
        </div>`;
      // Animate pins in on scroll
      const fieldObs = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        wrap.querySelectorAll('.field-pin').forEach((p,i) => setTimeout(() => { p.style.opacity='1'; }, i*45));
        fieldObs.unobserve(wrap);
      }, { threshold: 0.2 });
      fieldObs.observe(wrap);
    })();

    document.querySelectorAll('.section-title, .section-line').forEach(el => hide(el, 'up'));
    document.querySelectorAll('.card, .feature-card, .stat-block, .game-fact').forEach((el,i) => hide(el, 'up', i));
    startObserver();
  }

  // ══════════════════════════════════════════════════════════════════
  //  ACHIEVEMENTS
  // ══════════════════════════════════════════════════════════════════
  if (page === 'achievements') {
    document.body.classList.add('achievements-bg');
    const h1 = document.querySelector('.page-header h1');
    const ph = document.querySelector('.page-header p');
    if (h1) h1.style.animation = 'zoomIn 0.7s cubic-bezier(0.22,1,0.36,1) both';
    if (ph) ph.style.animation = 'zoomIn 0.7s cubic-bezier(0.22,1,0.36,1) 0.15s both';

    // ── CONFETTI BURST ───────────────────────────────────────────
    (function spawnConfetti() {
      const canvas = document.createElement('canvas');
      canvas.id = 'confetti-canvas';
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
      const COLORS = ['#cc0000','#ff3333','#a0a0a0','#d8d8d8','#ffffff','#7a0000'];
      const pieces = Array.from({ length: 120 }, () => ({
        x: Math.random() * canvas.width,
        y: -10 - Math.random() * canvas.height * 0.5,
        w: 6 + Math.random() * 8, h: 3 + Math.random() * 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        vx: (Math.random() - 0.5) * 3,
        vy: 2.5 + Math.random() * 3.5,
        rot: Math.random() * 360,
        spin: (Math.random() - 0.5) * 5,
        opacity: 0.85 + Math.random() * 0.15,
      }));
      let done = false;
      function draw() {
        if (done) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pieces.forEach(p => {
          p.x  += p.vx; p.y += p.vy; p.rot += p.spin; p.vy += 0.08;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x + p.w/2, p.y + p.h/2);
          ctx.rotate(p.rot * Math.PI / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
          ctx.restore();
        });
        requestAnimationFrame(draw);
        if (pieces.every(p => p.y > canvas.height + 20)) {
          done = true; canvas.remove();
        }
      }
      requestAnimationFrame(draw);
      window.addEventListener('resize', () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; });
    })();

    // ── SHARE RESULT CARD ────────────────────────────────────────
    (function buildShareCard() {
      const overlay = document.createElement('div');
      overlay.className = 'share-overlay'; overlay.id = 'share-overlay';
      overlay.innerHTML = `
        <div class="share-card">
          <div class="sc-badge">Team 3134G · Gearshift · VEX V5RC</div>
          <div class="sc-event-name" id="sc-event">—</div>
          <div class="sc-rank-num" id="sc-rank">—</div>
          <div class="sc-rank-label">Final Placement</div>
          <div class="sc-record-val" id="sc-record">—</div>
          <div class="sc-season" id="sc-season">Override 2026–27</div>
          <div class="sc-watermark">gearshift · team3134g.web.app</div>
          <div class="sc-actions">
            <button class="btn btn-outline btn-sm" id="sc-close-btn">Close</button>
          </div>
          <div class="sc-hint">Press Esc or click outside to close</div>
        </div>`;
      document.body.appendChild(overlay);
      overlay.addEventListener('click', e => { if (e.target===overlay) overlay.classList.remove('sh-open'); });
      document.getElementById('sc-close-btn')?.addEventListener('click', () => overlay.classList.remove('sh-open'));

      // Mark rows as clickable and attach handlers
      document.querySelectorAll('.achievements-table tbody tr').forEach(row => {
        if (row.cells.length < 4 || row.querySelector('[colspan]')) return;
        row.dataset.clickable = '1';
        row.addEventListener('click', () => {
          document.getElementById('sc-event').textContent  = row.cells[0]?.textContent?.trim() || '—';
          document.getElementById('sc-rank').textContent   = row.cells[2]?.textContent?.trim() || '—';
          document.getElementById('sc-record').textContent = row.cells[3]?.textContent?.trim() || '—';
          document.getElementById('sc-season').textContent = row.cells[5]?.textContent?.trim() || row.cells[4]?.textContent?.trim() || 'Override 2026–27';
          overlay.classList.add('sh-open');
        });
      });
    })();

    document.querySelectorAll('.achievements-table tbody tr').forEach((row,i) => hide(row, 'left', i));
    document.querySelectorAll('.card, .achievement-block').forEach((el,i) => hide(el, 'right', i));
    document.querySelectorAll('.section-title, .section-line').forEach(el => hide(el, 'up'));
    startObserver();
  }

  // ══════════════════════════════════════════════════════════════════
  //  COMPETE
  // ══════════════════════════════════════════════════════════════════
  if (page === 'compete') {
    document.querySelectorAll('.page-header h1, .page-header p').forEach(el => hide(el, 'up'));
    document.querySelectorAll('.section-title, .section-line').forEach(el => hide(el, 'up'));
    document.querySelectorAll('.skills-card, .record-summary').forEach((el,i) => hide(el, 'up', i));

    // ── PROGRESS RINGS animation ────────────────────────────────
    const CIRC = 358.1; // 2π × 57
    const ringObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.querySelectorAll('.ring-fill[data-pct]').forEach(ring => {
          const pct = parseFloat(ring.dataset.pct) || 0;
          ring.style.strokeDashoffset = CIRC * (1 - pct / 100);
          const valEl = entry.target.querySelector(`#${ring.id.replace('ring-','rval-')}`);
          if (valEl) animCount(valEl, parseFloat(valEl.dataset.target) || 0);
        });
        ringObs.unobserve(entry.target);
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('.rings-grid').forEach(el => ringObs.observe(el));

    function animCount(el, target) {
      let cur = 0; const step = target / (900 / 16);
      const tick = () => { cur = Math.min(cur + step, target); el.textContent = Math.floor(cur); if (cur < target) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }

    // ── HEATMAP populate ────────────────────────────────────────
    const hmGrid = document.getElementById('heatmap-grid');
    if (hmGrid) {
      // Placeholder match results — replace with real data or wire to RobotEvents
      const matches = [
        'win','win','loss','win','win','tie','win','loss','win','win',
        'win','loss','win','win','win','loss','win','tie','win','win',
        'loss','win','win','win','loss','win','win','win','loss','win',
      ];
      const totalSlots = 48;
      for (let i = 0; i < totalSlots; i++) {
        const cell = document.createElement('div');
        cell.className = 'hm-cell' + (matches[i] ? ` ${matches[i]}` : '');
        const labels = { win:'Win', loss:'Loss', tie:'Tie', '':'Upcoming' };
        cell.title = matches[i] ? `Match ${i+1}: ${labels[matches[i]]}` : `Match ${i+1}: Upcoming`;
        hmGrid.appendChild(cell);
      }
      // summary counts
      const w = matches.filter(m=>m==='win').length;
      const l = matches.filter(m=>m==='loss').length;
      const t = matches.filter(m=>m==='tie').length;
      const hmSummary = document.getElementById('hm-summary');
      if (hmSummary) hmSummary.textContent = `${w}W · ${l}L · ${t}T across ${matches.length} matches`;
    }

    // ── MATCH SCORE CALCULATOR ──────────────────────────────────
    function calcScore() {
      const ap  = Math.max(0, +document.getElementById('calc-ap')?.value  || 0);
      const yp  = Math.max(0, +document.getElementById('calc-yp')?.value  || 0);
      const mf  = Math.min(2, Math.max(0, +document.getElementById('calc-mf')?.value || 0));
      const tog = Math.min(4, Math.max(0, +document.getElementById('calc-tog')?.value || 0));
      const awp = +document.getElementById('calc-awp')?.value || 0;
      const ds  = Math.max(0, +document.getElementById('calc-ds')?.value  || 0);

      const pinPts    = ap * 5;
      const yelPts    = tog > 0 ? yp * 10 : 0;
      const mfPts     = mf * 8;
      const autoPts   = awp ? 12 : 0;
      const driverPts = ds;
      const total     = pinPts + yelPts + mfPts + autoPts + driverPts;

      const el = document.getElementById('calc-total');
      if (el) el.textContent = total;
      const bd = document.getElementById('calc-bd');
      if (bd) bd.innerHTML =
        `${ap} alliance pins × 5 = <strong>${pinPts}</strong><br>` +
        `${yp} yellow pins ${tog>0?'× 10 (toggle owned)':'(no toggle)'} = <strong>${yelPts}</strong><br>` +
        `${mf} robot${mf!==1?'s':''} in midfield × 8 = <strong>${mfPts}</strong><br>` +
        `Autonomous ${awp?'win point':'bonus (none)'} = <strong>${autoPts}</strong>` +
        (ds ? `<br>Driver skills pts = <strong>${driverPts}</strong>` : '');
    }
    document.querySelectorAll('#calc-ap,#calc-yp,#calc-mf,#calc-tog,#calc-ds').forEach(i => i?.addEventListener('input', calcScore));
    document.getElementById('calc-awp')?.addEventListener('change', calcScore);
    calcScore();

    // ── AWP GAUGE animation ─────────────────────────────────────
    const awpFill = document.querySelector('.awp-fill');
    const awpValEl = document.querySelector('.awp-val-text');
    if (awpFill) {
      const SEMI = 345.6; // π × r=110
      const awpObs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const pct = parseFloat(awpFill.dataset.pct) || 70;
          awpFill.style.strokeDashoffset = SEMI * (1 - pct / 100);
          if (awpValEl) {
            let cur = 0; const step = pct / (1000/16);
            const tick = () => { cur = Math.min(cur+step, pct); awpValEl.textContent = Math.floor(cur) + '%'; if (cur < pct) requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
          }
          awpObs.unobserve(entry.target);
        });
      }, { threshold: 0.4 });
      awpObs.observe(awpFill.closest('.awp-section') || awpFill);
    }

    // Animate skills bars (legacy bars kept hidden but JS still runs)
    const skillsObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.querySelectorAll('.skills-bar-fill[data-pct]').forEach(bar => {
          bar.style.width = bar.dataset.pct + '%';
        });
        skillsObs.unobserve(entry.target);
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('.skills-card').forEach(el => skillsObs.observe(el));

    document.querySelectorAll('.achievements-table tbody tr').forEach((row,i) => hide(row, i%2===0 ? 'left' : 'right', i));
    startObserver();
  }

  // ══════════════════════════════════════════════════════════════════
  //  NOTEBOOK
  // ══════════════════════════════════════════════════════════════════
  if (page === 'notebook') {
    document.body.classList.add('notebook-bg');

    const sub = document.querySelector('.page-header p');
    if (sub) {
      const text = sub.textContent.trim();
      sub.textContent = '';
      const cur = document.createElement('span');
      cur.className = 'typewriter-cursor';
      let i = 0;
      const type = () => {
        if (i === 0) sub.appendChild(cur);
        if (i < text.length) {
          sub.insertBefore(document.createTextNode(text[i++]), cur);
          setTimeout(type, 22);
        } else {
          setTimeout(() => cur.remove(), 1200);
        }
      };
      setTimeout(type, 400);
    }

    // ── NOTEBOOK TABLE OF CONTENTS ──────────────────────────────
    (function buildTOC() {
      const tocList = document.getElementById('nb-toc-list');
      if (!tocList) return;
      document.querySelectorAll('.timeline-entry').forEach((entry, i) => {
        const title = entry.querySelector('.timeline-title')?.textContent?.trim() || `Entry ${i+1}`;
        const date  = entry.querySelector('.timeline-date')?.textContent?.trim()  || '';
        entry.id = `nb-e${i}`;
        const li = document.createElement('li');
        li.innerHTML = `<a href="#nb-e${i}">${title}<span style="font-size:0.68rem;margin-left:0.4rem;opacity:0.5">${date}</span></a>`;
        li.querySelector('a').addEventListener('click', e => {
          e.preventDefault();
          entry.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        tocList.appendChild(li);
      });
    })();

    // ── NOTEBOOK SEARCH FILTER ───────────────────────────────────
    const searchWrap = document.querySelector('.nb-search-bar');
    const searchInput = document.querySelector('.nb-search-input');
    const searchClear = document.querySelector('.nb-search-clear');
    const searchCount = document.querySelector('.nb-search-count');
    const noResults   = document.querySelector('.nb-no-results');
    const allEntries  = document.querySelectorAll('.timeline-entry');
    if (searchInput) {
      function filterEntries() {
        const q = searchInput.value.trim().toLowerCase();
        let shown = 0;
        allEntries.forEach(entry => {
          const text = entry.textContent.toLowerCase();
          const match = !q || text.includes(q);
          entry.classList.toggle('nb-hidden', !match);
          if (match) shown++;
        });
        if (searchCount) searchCount.textContent = q ? `${shown} of ${allEntries.length}` : '';
        if (noResults) noResults.classList.toggle('nb-shown', shown === 0 && q.length > 0);
      }
      searchInput.addEventListener('input', filterEntries);
      searchClear?.addEventListener('click', () => { searchInput.value = ''; filterEntries(); searchInput.focus(); });
    }

    // ── TIMELINE reveal ─────────────────────────────────────────
    const tlObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('tl-visible');
        tlObs.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -20px 0px' });
    document.querySelectorAll('.timeline-entry').forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.07}s`;
      tlObs.observe(el);
    });

    document.querySelectorAll('.notebook-page').forEach((el,i) => hide(el, 'flip', i));
    document.querySelectorAll('.card').forEach((el,i) => hide(el, 'right', i));
    document.querySelectorAll('.section-title, .section-line, .page-header h1').forEach(el => hide(el, 'up'));
    startObserver();
  }

  // ══════════════════════════════════════════════════════════════════
  //  ROBOT
  // ══════════════════════════════════════════════════════════════════
  if (page === 'robot') {
    // Matrix-style canvas background (adapted for robot/code page)
    const canvas = document.createElement('canvas');
    canvas.className = 'matrix-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const chars = '3134GVEXABCDEF01{}();=>#/<>[]⚙️'.split('');
    const cols  = Math.floor(canvas.width / 18);
    const drops = Array(cols).fill(1);
    setInterval(() => {
      ctx.fillStyle = 'rgba(8,8,8,0.06)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drops.forEach((y, i) => {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(160,160,160,0.15)' : 'rgba(204,0,0,0.1)';
        ctx.font = '13px monospace';
        ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 18, y * 18);
        if (y * 18 > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      });
    }, 55);

    // Tab panel switching
    const tabBtns   = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        tabBtns.forEach(b => b.classList.remove('active'));
        tabPanels.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const panel = document.getElementById(target);
        if (panel) panel.classList.add('active');
      });
    });

    document.querySelectorAll('.card').forEach((el,i) => {
      el.style.cssText += `;opacity:0;transform:translateY(50px);transition:opacity 0.7s ease ${i*0.1}s,transform 0.7s cubic-bezier(0.22,1,0.36,1) ${i*0.1}s`;
      toReveal.push(el);
    });
    // ── COPY CODE BUTTONS ────────────────────────────────────────
    document.querySelectorAll('.code-block').forEach(block => {
      const wrap = document.createElement('div');
      wrap.className = 'code-wrap';
      block.parentNode.insertBefore(wrap, block);
      wrap.appendChild(block);
      block.style.marginTop = '0'; // code-wrap handles spacing
      const btn = document.createElement('button');
      btn.className = 'copy-btn'; btn.textContent = 'Copy';
      wrap.appendChild(btn);
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(block.textContent.trim()).then(() => {
          btn.textContent = '✓ Copied'; btn.classList.add('cb-copied');
          setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('cb-copied'); }, 1800);
        }).catch(() => { btn.textContent = 'Error'; setTimeout(() => btn.textContent='Copy', 1500); });
      });
    });

    // ── CARD FLIP — robot tab subsystem cards ───────────────────
    document.querySelectorAll('.tab-panel .card-grid .card').forEach(card => {
      const icon  = card.querySelector('.card-icon')?.textContent || '⚙️';
      const title = card.querySelector('h3')?.textContent || '';
      const body  = card.querySelector('p')?.textContent || '';
      const origHTML = card.innerHTML;
      card.classList.add('flip-card');
      card.style.minHeight = '190px';
      card.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-card-front">${origHTML}</div>
          <div class="flip-card-back">
            <div class="flip-back-icon">${icon}</div>
            <div class="flip-back-label">${title}</div>
            <div class="flip-back-detail">${body}</div>
          </div>
        </div>
        <span class="flip-hint">hover to flip</span>`;
    });

    // ── ROBOT SILHOUETTE ASSEMBLE ────────────────────────────────
    const silhouette = document.querySelector('.robot-silhouette');
    if (silhouette) {
      const assembleObs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          silhouette.classList.add('assembled');
          assembleObs.unobserve(silhouette);
        });
      }, { threshold: 0.3 });
      assembleObs.observe(silhouette);
    }

    document.querySelectorAll('.section-title, .section-line, .page-header h1, .page-header p, .robot-hero').forEach(el => hide(el, 'up'));
    startObserver();
  }

  // ══════════════════════════════════════════════════════════════════
  //  PAST SEASONS
  // ══════════════════════════════════════════════════════════════════
  if (page === 'past-seasons') {
    document.querySelectorAll('.page-header h1, .page-header p').forEach(el => hide(el, 'up'));
    document.querySelectorAll('.section-title, .section-line').forEach(el => hide(el, 'left'));
    document.querySelectorAll('.season-card').forEach((el,i) => hide(el, 'up', i));
    document.querySelectorAll('.achievements-table tbody tr').forEach((row,i) => hide(row, i%2===0 ? 'left' : 'right', i));
    startObserver();
  }

  // ══════════════════════════════════════════════════════════════════
  //  ABOUT
  // ══════════════════════════════════════════════════════════════════
  if (page === 'about') {
    document.body.classList.add('about-bg');
    const h1 = document.querySelector('.page-header h1');
    const ph = document.querySelector('.page-header p');
    if (h1) h1.style.animation = 'zoomIn 0.7s cubic-bezier(0.22,1,0.36,1) both';
    if (ph) ph.style.animation = 'zoomIn 0.7s cubic-bezier(0.22,1,0.36,1) 0.15s both';

    // ── SKILLS RADAR CHART ───────────────────────────────────────
    (function buildRadar() {
      const svg = document.getElementById('radar-svg');
      const legendWrap = document.getElementById('radar-legend');
      if (!svg) return;
      const skills = [
        { label: 'Programming', val: 85 },
        { label: 'Mechanical',  val: 80 },
        { label: 'Strategy',    val: 75 },
        { label: 'Driving',     val: 90 },
        { label: 'Notebook',    val: 72 },
        { label: 'Teamwork',    val: 95 },
      ];
      const N=skills.length, CX=130, CY=130, R=100;
      const pt = (i, r) => {
        const a = -Math.PI/2 + i*(2*Math.PI/N);
        return [CX + r*R*Math.cos(a), CY + r*R*Math.sin(a)];
      };
      let out = '';
      // Grid rings
      [0.2,0.4,0.6,0.8,1].forEach(r => {
        const pts = skills.map((_,i)=>pt(i,r).join(',')).join(' ');
        out += `<polygon class="radar-grid" points="${pts}"/>`;
      });
      // Axes
      skills.forEach((_,i) => {
        const [x,y]=pt(i,1);
        out += `<line class="radar-axis" x1="${CX}" y1="${CY}" x2="${x}" y2="${y}"/>`;
      });
      // Filled polygon
      const zeroPts = skills.map((_,i)=>pt(i,0).join(',')).join(' ');
      out += `<polygon class="radar-fill" id="radar-poly" points="${zeroPts}"/>`;
      // Dots
      skills.forEach((s,i) => {
        const [x,y]=pt(i,s.val/100);
        out += `<circle class="radar-dot" cx="${x}" cy="${y}" r="3.5" opacity="0" style="transition:opacity 0.3s ${(0.7+i*0.07).toFixed(2)}s"/>`;
      });
      // Labels
      skills.forEach((s,i) => {
        const [x,y]=pt(i,1.28);
        out += `<text class="radar-lbl" x="${x}" y="${y}">${s.label}</text>`;
      });
      svg.innerHTML = out;

      // Legend bars
      if (legendWrap) {
        legendWrap.innerHTML = skills.map((s,i)=>`
          <div class="rl-row">
            <span class="rl-name">${s.label}</span>
            <div class="rl-bar-bg"><div class="rl-bar" id="rl-${i}"></div></div>
            <span class="rl-val">${s.val}%</span>
          </div>`).join('');
      }

      // Animate on scroll
      const radarObs = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        const poly = svg.querySelector('#radar-poly');
        let prog = 0;
        (function tick() {
          prog = Math.min(prog + 0.022, 1);
          const ease = 1 - Math.pow(1-prog, 3);
          poly.setAttribute('points', skills.map((_,i)=>pt(i,ease*skills[i].val/100).join(',')).join(' '));
          if (prog < 1) requestAnimationFrame(tick);
          else svg.querySelectorAll('.radar-dot').forEach(d => d.setAttribute('opacity','1'));
        })();
        skills.forEach((_,i) => setTimeout(() => { const b=document.getElementById(`rl-${i}`); if(b) b.style.width=skills[i].val+'%'; }, i*80));
        radarObs.unobserve(entries[0].target);
      }, { threshold: 0.3 });
      radarObs.observe(svg);
    })();

    document.querySelectorAll('.member-card').forEach((el,i) => hide(el, 'flip', i));
    document.querySelectorAll('.card, .sponsor-card').forEach((el,i) => hide(el, 'up', i));
    document.querySelectorAll('.section-title, .section-line').forEach(el => hide(el, 'up'));
    startObserver();
  }
});
