// Dev only: layout audit for the deck. On index.html, in the console:
//   await import('./dev/audit.js').then(m => m.both())   // current theme, EN + ZH
//   await import('./dev/audit.js').then(m => m.all())    // dark + light, EN + ZH
// For every panel, in English and Chinese, it reports:
//   - the vertical extent of the text content (OVER if it leaves the panel
//     or runs under the floating nav)
//   - the title size and line count
//   - the viz mount size (it removes .no-viz so missing modules still report
//     the box their mount would get): report "container W x H" in reviews
//   - PHOTO-TEXT FAIL if a photograph overlaps any text box, unless the
//     photo frame carries data-photo-overlay="by-design"
//   - MIN-TEXT FAIL for any visible text rendered below MIN_PX, including
//     SVG <text> scaled down by its viewBox
//   - CONTRAST FAIL for any visible text whose colour, multiplied through
//     its own and every ancestor's opacity, falls below 4.5:1 against the
//     nearest opaque background (3:1 for text rendered at 24px and up).
//     Checked at the panel's first and last step. Gradient text is checked
//     at its weakest stop; SVG text uses its fill. Text over photographs is
//     measured by dev/hero-probe.js, not here. Opt out decorative text with
//     data-contrast="by-design" on it or an ancestor.
// When review finds a problem this script missed, add a check for it here.

const MIN_PX = 12;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const finish = () => {
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* ignore */ } });
  if (window.gsap) window.gsap.globalTimeline.getChildren(true, true, false).forEach((t) => { if (t.repeat() !== -1) t.progress(1); });
};

// Rendered font size in CSS pixels, SVG scaling included
function renderedSize(el) {
  const fs = parseFloat(getComputedStyle(el).fontSize);
  if (el instanceof SVGElement && el.getScreenCTM) {
    const m = el.getScreenCTM();
    if (m) return fs * Math.hypot(m.a, m.b);
  }
  return fs;
}

function smallText(panel) {
  const bad = [];
  const seen = new Set();
  panel.querySelectorAll('h1,h2,h3,h4,p,li,dt,dd,a,button,span,text,tspan,label').forEach((el) => {
    if (el.closest('.sr-only')) return;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (!own) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = renderedSize(el);
    if (px < MIN_PX - 0.05) {
      const key = `${el.tagName.toLowerCase()} ${px.toFixed(1)}px "${el.textContent.trim().slice(0, 24)}"`;
      if (!seen.has(key)) { seen.add(key); bad.push(key); }
    }
  });
  return bad;
}

/* ------------------------------ contrast ------------------------------ */
// Parses rgb(), rgba() and color(srgb ...) into [r, g, b, a] (0..255, 0..1)
function parseColor(s) {
  if (!s || s === 'transparent') return [0, 0, 0, 0];
  let m = s.match(/^rgba?\(([^)]+)\)/);
  if (m) {
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
  }
  m = s.match(/^color\(srgb\s+([^)]+)\)/);
  if (m) {
    const v = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat);
    return [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1];
  }
  return null;
}
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const over = (fg, a, bg) => [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));

// Background behind el: composite translucent ancestor backgrounds down to
// the first opaque one (page background if none)
function backgroundOf(el) {
  const layers = [];
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    if (n instanceof SVGElement && n.tagName.toLowerCase() !== 'svg') continue;
    const c = parseColor(getComputedStyle(n).backgroundColor);
    if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
  }
  let base = parseColor(getComputedStyle(document.body).backgroundColor);
  if (!base || base[3] < 1) base = parseColor(getComputedStyle(document.documentElement).backgroundColor);
  if (!base || base[3] < 1) base = [0, 0, 0, 1];
  let bg = base.slice(0, 3);
  if (layers.length && layers[layers.length - 1][3] >= 1) bg = layers.pop().slice(0, 3);
  for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], layers[i][3], bg);
  return bg;
}
function opacityChain(el) {
  let a = 1;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) a *= Number(getComputedStyle(n).opacity);
  return a;
}
// Text colours to test: SVG fill, gradient stops for background-clip text,
// otherwise the text fill colour or the colour
function textColours(el, cs) {
  if (el instanceof SVGElement) return [parseColor(cs.fill)].filter(Boolean);
  const fill = parseColor(cs.webkitTextFillColor);
  if (fill && fill[3] === 0) {
    // Transparent fill: the text shows a background-clip: text gradient set
    // on this element or an ancestor (the hero title's lines)
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const ncs = getComputedStyle(n);
      if (ncs.backgroundImage.includes('gradient') && (ncs.webkitBackgroundClip === 'text' || ncs.backgroundClip === 'text')) {
        return (ncs.backgroundImage.match(/rgba?\([^)]+\)|color\(srgb[^)]+\)/g) || []).map(parseColor).filter(Boolean);
      }
    }
    return [];
  }
  return [fill && fill[3] > 0 ? fill : parseColor(cs.color)].filter(Boolean);
}
export function lowContrast(scope) {
  const bad = [];
  const seen = new Set();
  scope.querySelectorAll('h1,h2,h3,h4,h5,p,li,dt,dd,a,button,span,em,strong,small,label,text,tspan').forEach((el) => {
    if (el.closest('.sr-only, [data-contrast="by-design"], [aria-disabled="true"], :disabled')) return;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (!own) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return;
    const alpha = opacityChain(el);
    if (alpha === 0) return;
    const px = renderedSize(el);
    const need = px >= 24 ? 3 : 4.5;
    const bg = backgroundOf(el);
    let worst = Infinity;
    textColours(el, cs).forEach((c) => { worst = Math.min(worst, ratio(over(c, c[3] * alpha, bg), bg)); });
    if (worst < need) {
      const key = `${el.tagName.toLowerCase()} ${worst.toFixed(2)}:1 (needs ${need}) "${el.textContent.trim().slice(0, 24)}"`;
      if (!seen.has(key)) { seen.add(key); bad.push(key); }
    }
  });
  return bad;
}

export async function audit({ withViz = true } = {}) {
  const out = [];
  const photos = [];
  if (withViz) document.querySelectorAll('.panel.no-viz').forEach((p) => p.classList.remove('no-viz'));
  for (const p of document.querySelectorAll('[data-panel]')) {
    window.deck.goTo(p.id, { immediate: true });
    await sleep(150); finish(); await sleep(60);
    const H = innerHeight;
    let maxB = 0, minT = 1e9;
    p.querySelectorAll('.panel__inner *').forEach((el) => {
      if (el.closest('.viz')) return;
      const r = el.getBoundingClientRect();
      if (!r.height || getComputedStyle(el).visibility === 'hidden') return;
      maxB = Math.max(maxB, r.bottom); minT = Math.min(minT, r.top);
    });
    const h = p.querySelector('[data-panel-title]');
    const cs = getComputedStyle(h);
    const fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.2;
    const lines = Math.round(h.getBoundingClientRect().height / lh);
    const m = p.querySelector('.panel__media .viz');
    const mr = m && m.getBoundingClientRect();
    const over = maxB > H - 8 || minT < 56;
    // Any intersection between a photograph and a text box is a failure
    // (faded mask regions are not exempt)
    const hits = [];
    const designed = [];
    const textEls = [...p.querySelectorAll('h1,h2,h3,p,li,dt,dd,a,button,span')].filter((el) => !el.closest('.photo-frame') && !el.closest('.viz') && el.textContent.trim() && getComputedStyle(el).visibility !== 'hidden');
    p.querySelectorAll('.photo-frame').forEach((ph) => {
      if (!ph.querySelector('img')) return;
      const a = ph.getBoundingClientRect();
      textEls.forEach((el) => {
        if ([...el.children].some((c) => textEls.includes(c))) return; // leaf text boxes only
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) return;
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) (ph.dataset.photoOverlay === 'by-design' ? designed : hits).push(`${(el.className || el.tagName).toString().split(' ')[0]}@${Math.round(b.top)}-${Math.round(b.bottom)}`);
      });
      photos.push(`${p.id} photo ${Math.round(a.left)},${Math.round(a.top)} ${Math.round(a.width)}x${Math.round(a.height)}`);
    });
    const small = smallText(p);
    // Contrast at the first step (above) and at the last step
    const contrast = lowContrast(p);
    const entry = window.deck.panels && window.deck.panels.find((q) => q.el === p);
    const lastStep = (entry ? entry.steps : 1) - 1;
    if (lastStep > 0) {
      window.deck.goTo(p.id, lastStep, { immediate: true });
      await sleep(150); finish(); await sleep(60);
      lowContrast(p).forEach((k) => { if (!contrast.includes(k)) contrast.push(`${k} @last`); });
    }
    out.push(`${p.id}: ${Math.round(minT)}-${Math.round(maxB)}/${H}${over ? ' OVER' : ''} title ${fs}px x${lines}`
      + `${mr ? ` mount ${Math.round(mr.width)}x${Math.round(mr.height)}` : ''}`
      + `${hits.length ? ` PHOTO-TEXT FAIL [${hits.join(', ')}]` : ''}`
      + `${designed.length ? ` photo-under-text by design: ${designed.length} boxes` : ''}`
      + `${small.length ? ` MIN-TEXT FAIL [${small.join('; ')}]` : ''}`
      + `${contrast.length ? ` CONTRAST FAIL [${contrast.join('; ')}]` : ''}`);
  }
  // Page chrome (nav, rail) on the last panel visited
  const chrome = [...document.querySelectorAll('.nav, .rail')].flatMap((el) => lowContrast(el));
  out.push(`chrome: ${chrome.length ? `CONTRAST FAIL [${chrome.join('; ')}]` : 'contrast ok'}`);
  return out.join('\n') + '\n' + photos.join('\n');
}

export async function both() {
  const i18n = await import(new URL('../js/i18n.js', import.meta.url).href);
  const start = i18n.getLang();
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  i18n.setLang('en'); await document.fonts.ready; await sleep(400);
  let r = `EN ${theme} ${innerWidth}x${innerHeight}\n${await audit()}`;
  i18n.setLang('zh'); await document.fonts.ready; await sleep(400);
  r += `\nZH ${theme}\n${await audit()}`;
  i18n.setLang(start);
  return r;
}

// Both themes (without storing a choice), then back to the starting theme
export async function all() {
  const th = await import(new URL('../js/theme.js', import.meta.url).href);
  const start = th.getTheme();
  let r = '';
  for (const t of ['dark', 'light']) {
    th.setTheme(t, { persist: false }); await sleep(300);
    r += `${r ? '\n' : ''}${await both()}`;
  }
  th.setTheme(start, { persist: false });
  return r;
}
