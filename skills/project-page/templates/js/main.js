// main.js: boot for index.html
// Deck controller, navigation, language, motion and theme toggles, the two
// foundation panel behaviours (tagline reveal, stepper) and the viz loader.
//
// Exports are reused by dev/harness.html. The page boots automatically
// unless <html data-harness> is set.

import { t, getLang, toggleLang, onLangChange, applyTranslations } from './i18n.js';
import { createDeck, decideMode } from './deck.js';
import { getTheme, onThemeChange, initThemeToggles } from './theme.js';
import { storeKey } from './store.js';

const html = document.documentElement;

export const isReducedMotion = () => html.classList.contains('reduced-motion');
export const isMobile = () => window.matchMedia('(max-width: 767.98px)').matches;

let deckRef = null;
export const getDeck = () => deckRef;

/* ------------------------------------------------------------------------
   Viz loader (module contract: references/deck-and-viz-contract.md)
   ------------------------------------------------------------------------ */
export function createCtx({ mode }) {
  const subs = new Set();
  const ctx = {
    gsap: window.gsap,
    lang: getLang(),
    mode,
    reducedMotion: isReducedMotion(),
    isMobile,
    onLangChange(fn) {
      const off = onLangChange(fn);
      subs.add(off);
      return off;
    },
    // Modules that draw with CSS tokens (SVG classes, var()) need nothing
    // here: a theme switch restyles them. Only modules that bake colours
    // into pixels or attributes (canvas, WebGL, computed values) must
    // subscribe and redraw.
    theme: getTheme(),
    onThemeChange(fn) {
      const off = onThemeChange(fn);
      subs.add(off);
      return off;
    },
  };
  subs.add(onLangChange((lang) => { ctx.lang = lang; })); // keep ctx.lang current
  subs.add(onThemeChange((theme) => { ctx.theme = theme; }));
  Object.defineProperty(ctx, '_dispose', { value: () => { subs.forEach((off) => off()); subs.clear(); } });
  return ctx;
}

const NAME_RE = /^[a-z0-9_-]+$/;

// Resolves to { name, root, instance, destroy } or null. Never throws.
// opts.mode        'deck' | 'flow'
// opts.onError     (name, err, phase) optional, the harness shows it
// opts.moduleUrl   optional override of js/viz/<name>.js
export async function mountViz(root, { mode = 'deck', onError, moduleUrl } = {}) {
  const name = root.dataset.viz;
  if (!name || !NAME_RE.test(name)) return null;
  root.dataset.vizState = 'loading';
  const fail = (err, phase) => {
    root.dataset.vizState = 'failed';
    console.debug(`[viz] "${name}" ${phase === 'import' ? 'not loaded' : phase + ' failed'}`, err);
    onError?.(name, err, phase);
    return null;
  };
  let mod;
  try {
    mod = await import(moduleUrl || new URL(`./viz/${name}.js`, import.meta.url).href);
  } catch (err) {
    return fail(err, 'import');
  }
  const api = mod && (mod.default || mod);
  if (!api || typeof api.init !== 'function') return fail(new Error('no default export with init()'), 'contract');
  const ctx = createCtx({ mode });
  let instance;
  try {
    instance = api.init(root, ctx) || {};
  } catch (err) {
    ctx._dispose();
    root.replaceChildren();
    return fail(err, 'init');
  }
  const n = Number(instance.steps);
  if (!(Number.isInteger(n) && n >= 1)) instance.steps = 1;
  const offLang = onLangChange((lang) => {
    try { instance.setLang?.(lang); } catch (err) { console.debug(`[viz] "${name}" setLang() threw`, err); }
  });
  root.dataset.vizState = 'ready';
  return {
    name,
    root,
    instance,
    destroy() {
      offLang();
      ctx._dispose();
      try { instance.destroy?.(); } catch (err) { console.debug(`[viz] "${name}" destroy() threw`, err); }
      root.replaceChildren();
      delete root.dataset.vizState;
    },
  };
}

// Mounts every [data-viz] in scope and registers each with the deck.
// A panel whose module fails to load gets .no-viz and collapses to its text.
export async function mountAll(deck, scope = document, opts = {}) {
  const roots = [...scope.querySelectorAll('[data-viz]')];
  return Promise.all(roots.map(async (root) => {
    const res = await mountViz(root, { mode: deck.mode, ...opts });
    const panel = root.closest('[data-panel]');
    if (res) deck.register(panel, res.instance);
    else if (panel && !root.classList.contains('viz--backdrop')) panel.classList.add('no-viz');
    return res;
  }));
}

/* ------------------------------------------------------------------------
   Motion toggle (nav and mobile menu). Motion is ON by default; the choice
   is stored as localStorage <prefix>motion = reduced and applied by reloading, so
   every module re-inits cleanly in the chosen state. ?rm is dropped from the
   URL on toggle so the stored choice wins. See references/motion.md.
   ------------------------------------------------------------------------ */
// A toggle button keeps one fixed label ("Reduce motion") and carries the
// state in aria-pressed (true = reduced), like the theme toggle; a label that
// flips with the state would read "Play animations, pressed" under ?rm=1.
// The icon shows the state: pause while animations play, play when reduced.
export function syncMotionToggles() {
  const reduced = isReducedMotion();
  document.querySelectorAll('[data-motion-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(reduced)));
}
export function initMotionToggles() {
  syncMotionToggles();
  onLangChange(syncMotionToggles);
  document.querySelectorAll('[data-motion-toggle]').forEach((b) => b.addEventListener('click', () => {
    const next = isReducedMotion() ? 'full' : 'reduced';
    try {
      localStorage.setItem(storeKey('motion'), next); // explicit choice: also ends the first visit hint
    } catch (e) { /* storage blocked: fall back to the URL */ }
    const url = new URL(location.href);
    url.searchParams.delete('rm');
    let stored = null;
    try { stored = localStorage.getItem(storeKey('motion')); } catch (e) { /* ignore */ }
    if (stored === null) url.searchParams.set('rm', next === 'reduced' ? '1' : '0');
    // Same URL (hash included) would only be a fragment navigation: reload
    if (url.href === location.href) location.reload(); else location.replace(url.href);
  }));
}

/* ------------------------------------------------------------------------
   Foundation panels (no viz module needed)
   ------------------------------------------------------------------------ */

// Tagline reveal: words light up in sequence when the panel is entered.
// English splits on spaces; Chinese splits into short words with
// Intl.Segmenter (falls back to characters), punctuation stays attached.
function segmentText(text, lang) {
  const out = [];
  if (lang === 'zh') {
    let parts;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      parts = [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)].map((s) => ({ text: s.segment, word: !!s.isWordLike }));
    } else {
      parts = [...text].map((ch) => ({ text: ch, word: !/[\s\p{P}]/u.test(ch) }));
    }
    parts.forEach((p) => {
      if (/^\s+$/.test(p.text)) { out.push({ text: p.text, word: false }); return; }
      const prev = out[out.length - 1];
      if (!p.word && prev && prev.word) prev.text += p.text;
      else out.push({ text: p.text, word: true });
    });
    return out;
  }
  text.split(/(\s+)/).forEach((p) => { if (p) out.push({ text: p, word: !/^\s+$/.test(p) }); });
  return out;
}

export function taglinePanel(el, { mode, reducedMotion }) {
  let words = [];
  let timers = [];
  let lit = false;
  const animated = mode === 'deck' && !reducedMotion;
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  // Wrap every word of every text node, keeping inline markup such as the
  // <em class="accent"> phrase (its words light in the accent colour).
  const wrapText = (node, lang) => {
    const frag = document.createDocumentFragment();
    segmentText(node.nodeValue, lang).forEach((seg) => {
      if (!seg.word) { frag.append(seg.text); return; }
      const span = document.createElement('span');
      span.className = 'tw';
      span.textContent = seg.text;
      frag.append(span);
    });
    node.replaceWith(frag);
  };
  const split = () => {
    const key = el.dataset.i18nHtml || el.dataset.i18n;
    const tpl = document.createElement('template');
    if (el.dataset.i18nHtml) tpl.innerHTML = t(key); else tpl.content.append(t(key));
    const lang = getLang();
    const walker = document.createTreeWalker(tpl.content, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((n) => wrapText(n, lang));
    el.replaceChildren(tpl.content);
    words = [...el.querySelectorAll('.tw')];
  };
  const lightAll = () => { clear(); words.forEach((w) => w.classList.add('is-lit')); lit = true; };
  if (animated) split();
  onLangChange(() => { if (!animated) return; split(); if (lit) lightAll(); });
  return {
    steps: 1,
    enter({ direction, immediate }) {
      if (!animated) return;
      clear();
      words.forEach((w) => w.classList.remove('is-lit'));
      if (immediate || direction < 0) { lightAll(); return; }
      lit = true;
      const per = Math.min(110, 2400 / Math.max(1, words.length));
      words.forEach((w, i) => timers.push(setTimeout(() => w.classList.add('is-lit'), 450 + i * per)));
    },
    goToStep() {},
    leave() { clear(); },
  };
}

// Stepper: N steps, one stage highlighted per step, all stages visible.
export function stagesPanel(list, { mode }) {
  const stages = [...list.querySelectorAll('[data-stage]')];
  const render = (i) => {
    list.dataset.active = String(i);
    list.style.setProperty('--progress', String((i + 1) / stages.length));
    stages.forEach((s, k) => {
      s.classList.toggle('is-current', k === i);
      s.classList.toggle('is-reached', k <= i);
    });
  };
  if (mode !== 'deck') return { steps: 1 }; // flow: everything shown, nothing highlighted
  render(0);
  return {
    steps: stages.length,
    enter({ step }) { render(step); },
    goToStep(i) { render(i); },
    leave() {},
  };
}

/* ------------------------------------------------------------------------
   Navigation: mobile menu and current section
   ------------------------------------------------------------------------ */
let menuOpen = false;
let menuEls = null;

function setMenuLabel() {
  if (menuEls) menuEls.toggle.setAttribute('aria-label', t(menuOpen ? 'nav.menuClose' : 'nav.menuOpen'));
}

function openMenu() {
  if (!menuEls || menuOpen) return;
  menuOpen = true;
  const { menu, toggle } = menuEls;
  menu.removeAttribute('inert');
  menu.setAttribute('aria-hidden', 'false');
  menu.classList.add('is-open');
  toggle.setAttribute('aria-expanded', 'true');
  html.classList.add('menu-open');
  deckRef?.pause();
  setMenuLabel();
  const first = menu.querySelector('a');
  setTimeout(() => first?.focus({ preventScroll: true }), 60);
}

export function closeMenu({ returnFocus = false } = {}) {
  if (!menuEls || !menuOpen) return;
  menuOpen = false;
  const { menu, toggle } = menuEls;
  menu.classList.remove('is-open');
  menu.setAttribute('inert', '');
  menu.setAttribute('aria-hidden', 'true');
  toggle.setAttribute('aria-expanded', 'false');
  html.classList.remove('menu-open');
  deckRef?.resume();
  setMenuLabel();
  if (returnFocus) toggle.focus();
}

export function initNav() {
  const menu = document.querySelector('[data-menu]');
  const toggle = document.querySelector('[data-menu-toggle]');
  if (menu && toggle) {
    menuEls = { menu, toggle };
    [...menu.querySelectorAll('.mobile-menu__links > li'), menu.querySelector('.mobile-menu__foot')]
      .filter(Boolean)
      .forEach((el, i) => el.style.setProperty('--i', i));
    toggle.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) closeMenu({ returnFocus: true }); });
    window.matchMedia('(min-width: 1200px)').addEventListener('change', (e) => { if (e.matches) closeMenu(); });
    setMenuLabel();
    onLangChange(setMenuLabel);
  }

  // Current section in the nav follows the deck (panels share a nav group)
  const links = [...document.querySelectorAll('[data-nav-link]')];
  window.addEventListener('deck:change', (e) => {
    const panel = document.getElementById(e.detail.panel);
    const group = panel?.dataset.navGroup;
    links.forEach((a) => {
      if (a.dataset.navLink === group) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  });
}

// In page links (#id) go through the deck: panel jump in deck mode, scroll in flow mode
export function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const id = a.getAttribute('href').slice(1);
    if (!id) return;
    if (id === 'main') { // skip link
      e.preventDefault();
      const title = deckRef?.panel?.el.querySelector('[data-panel-title]');
      if (title) { title.setAttribute('tabindex', '-1'); title.focus(); }
      return;
    }
    if (!deckRef || deckRef.indexOf(id) < 0) return;
    e.preventDefault();
    closeMenu();
    const keyboard = e.detail === 0; // activated from the keyboard
    deckRef.goTo(id, 0, { source: keyboard ? 'nav' : 'pointer' });
    if (deckRef.mode === 'flow') history.replaceState(history.state, '', `#${id}`);
  });
}

export function initLangToggles() {
  document.querySelectorAll('[data-lang-toggle]').forEach((btn) => btn.addEventListener('click', () => toggleLang()));
  initMotionToggles();
}

/* ------------------------------------------------------------------------
   Hero: the photograph's top edge follows the bottom of the headline. The
   offset is measured from layout (offsetTop ignores the entrance slide) and
   stored on the panel as --hero-h1-bottom; CSS falls back to 46 percent.
   Right of the headline's ink plus 24px the photograph may rise to its box's
   top edge: --hero-clear-x, in box pixels, stored on .hero__media. Both are
   re-measured on boot, resize, font load, language change and any size
   change of the headline. dev/hero-probe.js checks the result.
   ------------------------------------------------------------------------ */
/* ------------------------------------------------------------------------
   Photo clearance: .photo-frame[data-clear-text] keeps its photograph
   transparent over the panel's text (css/base.css). Measures the ink of
   every text node in the panel (outside the frame) that falls inside the
   frame, and writes --clear-x / --clear-y relative to the frame: right and
   bottom edge of that ink plus 24px. No text inside: both 0 (full photo).
   ------------------------------------------------------------------------ */
export function initPhotoClearance() {
  const frames = [...document.querySelectorAll('.photo-frame[data-clear-text]')];
  if (!frames.length) return;
  const measure = () => frames.forEach((frame) => {
    const panel = frame.closest('[data-panel]') || frame.parentElement;
    const f = frame.getBoundingClientRect();
    if (!f.width || !f.height) return;
    let right = -Infinity, bottom = -Infinity;
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.data.trim() && !frame.contains(n) && !n.parentElement.closest('.sr-only') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const rg = document.createRange(); rg.selectNodeContents(n);
      [...rg.getClientRects()].forEach((b) => {
        if (!b.width || b.right <= f.left || b.left >= f.right || b.bottom <= f.top || b.top >= f.bottom) return;
        right = Math.max(right, b.right); bottom = Math.max(bottom, b.bottom);
      });
    }
    const x = right === -Infinity ? 0 : Math.max(0, Math.round(right + 24 - f.left));
    const y = bottom === -Infinity ? 0 : Math.max(0, Math.round(bottom + 24 - f.top));
    if (frame.style.getPropertyValue('--clear-x') !== `${x}px`) frame.style.setProperty('--clear-x', `${x}px`);
    if (frame.style.getPropertyValue('--clear-y') !== `${y}px`) frame.style.setProperty('--clear-y', `${y}px`);
  });
  measure();
  window.addEventListener('resize', measure);
  onLangChange(measure); // runs after the new strings are in the DOM
  if (document.fonts) { document.fonts.ready.then(measure); document.fonts.addEventListener?.('loadingdone', measure); }
  // The text block changes size with the language and the fonts; the frame
  // with the viewport
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(measure);
    frames.forEach((fr) => {
      ro.observe(fr);
      const panel = fr.closest('[data-panel]');
      if (panel) panel.querySelectorAll('.panel__inner').forEach((el) => ro.observe(el));
    });
  }
}

export function initHeroMeasure() {
  const panel = document.querySelector('.panel--hero');
  const h1 = panel && panel.querySelector('.hero__title');
  if (!h1) return;
  const measure = () => {
    let y = h1.offsetHeight, el = h1;
    while (el && el !== panel) { y += el.offsetTop; el = el.offsetParent; }
    if (el !== panel) return; // the panel must be in the headline's offsetParent chain
    const v = `${Math.round(y)}px`;
    if (panel.style.getPropertyValue('--hero-h1-bottom') !== v) panel.style.setProperty('--hero-h1-bottom', v);
    const media = panel.querySelector('.hero__media');
    if (!media) return;
    let right = 0;
    h1.querySelectorAll('.hero__line').forEach((line) => {
      const rg = document.createRange(); rg.selectNodeContents(line);
      [...rg.getClientRects()].forEach((b) => { if (b.width) right = Math.max(right, b.right); });
    });
    const x = `${Math.max(0, Math.round(right + 24 - media.getBoundingClientRect().left))}px`;
    if (media.style.getPropertyValue('--hero-clear-x') !== x) media.style.setProperty('--hero-clear-x', x);
  };
  measure();
  window.addEventListener('resize', measure);
  onLangChange(measure);
  if (document.fonts) { document.fonts.ready.then(measure); document.fonts.addEventListener?.('loadingdone', measure); }
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(h1);
}

/* ------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------ */
function boot() {
  applyTranslations(document);
  const { mode, forced } = decideMode();
  const reducedMotion = isReducedMotion();
  const deck = createDeck({ mode, forcedMode: forced, reducedMotion, t });
  deckRef = deck;
  window.deck = deck;
  onLangChange(() => deck.refreshLabels());

  document.querySelectorAll('[data-tagline]').forEach((el) => deck.register(el, taglinePanel(el, { mode, reducedMotion })));
  document.querySelectorAll('[data-stages]').forEach((el) => deck.register(el, stagesPanel(el, { mode })));

  // A late frame catches up to real time instead of advancing 33 ms, so a
  // throttled (hidden or occluded) window never leaves a transition half done
  if (window.gsap) window.gsap.ticker.lagSmoothing(0);
  initNav();
  initAnchors();
  initLangToggles();
  initThemeToggles();
  initHeroMeasure();
  initPhotoClearance();
  deck.start();
  mountAll(deck);
  html.classList.add('booted');
  // Photographs are lazy for the first view; once the page has loaded, fetch
  // and decode the rest so a deck panel never shows a blank frame on entry
  const warm = () => document.querySelectorAll('img.photo').forEach((img) => {
    img.loading = 'eager';
    if (img.decode) img.decode().catch(() => {});
  });
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });
}

if (!html.hasAttribute('data-harness')) boot();
