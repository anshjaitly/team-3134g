// lang.js — Language selector + Google Translate
// Fixes: GT toolbar popup, body top glitch, slow translation trigger

const LANGS = [
  { code: 'en',    native: 'English',    flag: '🇺🇸' },
  { code: 'es',    native: 'Español',    flag: '🇪🇸' },
  { code: 'zh-CN', native: '中文',        flag: '🇨🇳' },
  { code: 'fr',    native: 'Français',   flag: '🇫🇷' },
  { code: 'de',    native: 'Deutsch',    flag: '🇩🇪' },
  { code: 'ja',    native: '日本語',      flag: '🇯🇵' },
  { code: 'ko',    native: '한국어',      flag: '🇰🇷' },
  { code: 'pt',    native: 'Português',  flag: '🇧🇷' },
  { code: 'hi',    native: 'हिन्दी',      flag: '🇮🇳' },
  { code: 'ar',    native: 'العربية',    flag: '🇸🇦' },
  { code: 'ru',    native: 'Русский',    flag: '🇷🇺' },
  { code: 'vi',    native: 'Tiếng Việt', flag: '🇻🇳' },
];

function getSaved() { return localStorage.getItem('preferred-lang') || 'en'; }

// ── 1. NUKE all Google Translate UI immediately ──────────────────────────────
// Injected before anything else so the GT bar never flashes visible.
(function suppressGT() {
  const s = document.createElement('style');
  s.id = 'gt-suppress';
  s.textContent = `
    /* Kill the floating GT toolbar iframe */
    .goog-te-banner-frame,
    .skiptranslate,
    #goog-gt-tt,
    .goog-te-balloon-frame,
    .VIpgJd-ZVi9od-aZ2wEe-wOHMyf,
    .VIpgJd-ZVi9od-ORHb-OEVmcd,
    .VIpgJd-ZVi9od-SmfZ-OEVmcd-s-qJvnh,
    .VIpgJd-ZVi9od-xl07Ob-lTBxed,
    .goog-tooltip, .goog-tooltip-content,
    .goog-text-highlight {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    /* Stop GT from pushing the page down */
    body { top: 0px !important; position: static !important; }
    html body { margin-top: 0 !important; min-height: 100%; }
    /* Hide the gadget text GT adds */
    .goog-te-gadget { font-size: 0 !important; height: 0 !important; overflow: hidden !important; }
    .goog-te-gadget > span { display: none !important; }
    .goog-te-gadget > div { display: none !important; }
  `;
  // Prepend so it has highest priority
  document.head ? document.head.prepend(s) : document.addEventListener('DOMContentLoaded', () => document.head.prepend(s));
})();

// ── 2. MutationObserver — keep body.top = 0 whenever GT tries to change it ──
(function watchBodyTop() {
  const fix = () => {
    if (document.body && document.body.style.top && document.body.style.top !== '0px') {
      document.body.style.top = '0px';
    }
  };
  // Run once the body exists
  if (document.body) {
    new MutationObserver(fix).observe(document.body, { attributes: true, attributeFilter: ['style'] });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      new MutationObserver(fix).observe(document.body, { attributes: true, attributeFilter: ['style'] });
    });
  }
})();

// ── 3. Cookie helpers ────────────────────────────────────────────────────────
function setCookie(code) {
  const exp = 'expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/';
  if (code === 'en') {
    document.cookie = `googtrans=; ${exp}`;
    document.cookie = `googtrans=; ${exp}; domain=.${location.hostname}`;
  } else {
    const v = `/en/${code}`;
    document.cookie = `googtrans=${v}; path=/`;
    // Only set domain cookie on real hostnames, not localhost
    if (location.hostname && location.hostname !== 'localhost' && !location.hostname.match(/^\d/)) {
      document.cookie = `googtrans=${v}; path=/; domain=.${location.hostname}`;
    }
  }
}

// ── 4. Apply language ────────────────────────────────────────────────────────
function applyLang(code) {
  localStorage.setItem('preferred-lang', code);
  localStorage.setItem('lang-selected', 'true');
  setCookie(code);

  const modal = document.getElementById('lang-modal');
  if (modal) {
    modal.classList.add('lang-modal-exit');
    setTimeout(() => modal.remove(), 350);
  }

  // Close nav dropdown too
  document.getElementById('lang-nav-dropdown')?.classList.remove('open');

  window.location.reload();
}
window.applyLang = applyLang;

// ── 5. Force translation after widget loads ──────────────────────────────────
// Google Translate creates a hidden <select class="goog-te-combo">.
// We immediately trigger it with the saved language so translation fires
// on every page load without the user having to re-select.
function forceSavedLang() {
  const saved = getSaved();
  if (saved === 'en') return;

  let tries = 0;
  function attempt() {
    // Fastest path: internal doGTranslate helper
    if (typeof doGTranslate === 'function') {
      doGTranslate(`en|${saved}`);
      return;
    }
    // Standard path: set the hidden select combo
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      if (combo.value !== saved) {
        combo.value = saved;
        combo.dispatchEvent(new Event('change'));
      }
      return;
    }
    // Retry every 100ms, up to 5 seconds
    if (++tries < 50) setTimeout(attempt, 100);
  }
  attempt(); // Start immediately — no delay
}

// ── 6. GT widget init callback ───────────────────────────────────────────────
window.googleTranslateElementInit = function () {
  new google.translate.TranslateElement({
    pageLanguage: 'en',
    includedLanguages: LANGS.map(l => l.code).join(','),
    autoDisplay: false,
    multilanguagePage: false,
  }, 'gt-wrap');

  forceSavedLang();
};

// ── 7. First-visit modal ─────────────────────────────────────────────────────
function buildModal() {
  const modal = document.createElement('div');
  modal.id = 'lang-modal';
  modal.className = 'lang-modal';
  modal.innerHTML = `
    <div class="lang-modal-box">
      <div class="lang-modal-logo">3134<span>G</span></div>
      <h2 class="lang-modal-title">Select Your Language</h2>
      <p class="lang-modal-sub">Choose a language — change it anytime from the nav.</p>
      <div class="lang-grid">
        ${LANGS.map(l => `
          <button class="lang-option" onclick="applyLang('${l.code}')">
            <span class="lang-flag">${l.flag}</span>
            <span class="lang-native">${l.native}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('lang-modal-visible'));
}

// ── 8. Nav dropdown ──────────────────────────────────────────────────────────
function buildNavLang() {
  const slot = document.getElementById('lang-selector');
  if (!slot) return;
  const cur = LANGS.find(l => l.code === getSaved()) || LANGS[0];
  slot.innerHTML = `
    <div class="lang-nav-wrap" id="lang-nav-wrap">
      <button class="lang-nav-btn" id="lang-nav-btn" aria-label="Change language">
        <span>${cur.flag}</span>
        <span class="lang-nav-code">${cur.code.toUpperCase()}</span>
        <span class="lang-nav-arrow">▾</span>
      </button>
      <div class="lang-nav-dropdown" id="lang-nav-dropdown">
        ${LANGS.map(l => `
          <button class="lang-nav-option${l.code === getSaved() ? ' active' : ''}"
                  onclick="applyLang('${l.code}')">
            ${l.flag} ${l.native}
          </button>
        `).join('')}
      </div>
    </div>
  `;
  const btn  = document.getElementById('lang-nav-btn');
  const drop = document.getElementById('lang-nav-dropdown');
  btn.addEventListener('click', e => { e.stopPropagation(); drop.classList.toggle('open'); });
  document.addEventListener('click', () => drop.classList.remove('open'));
}

// ── 9. Boot ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Hidden GT mount point — rendered completely off-screen
  const gt = document.createElement('div');
  gt.id = 'gt-wrap';
  gt.setAttribute('aria-hidden', 'true');
  gt.style.cssText = 'position:absolute;top:-9999px;left:-9999px;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);';
  document.body.appendChild(gt);

  // Load GT script — fires googleTranslateElementInit when ready
  const s = document.createElement('script');
  s.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  s.async = true;
  document.head.appendChild(s);

  buildNavLang();

  if (!localStorage.getItem('lang-selected')) {
    setTimeout(buildModal, 350);
  }
});
