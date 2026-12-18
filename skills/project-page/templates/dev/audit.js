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
//     at every stop; SVG text uses its fill times fill-opacity, over the
//     fill of the shape drawn behind it; an opacity group fades its own
//     background together with the text. Every element that holds a text
//     node is checked (TreeWalker). A colour the parser cannot read is
//     reported as UNPARSED, never passed. Opt out decorative text with
//     data-contrast="by-design" on it or an ancestor.
//   - PHOTO CONTRAST FAIL for text (and the nav and rail label) over a
//     photograph, measured pixel by pixel through the photo's masks by
//     dev/photo-probe.js, at the first and last step; UNMEASURED (never a
//     pass) where a mask, an image or a colour could not be evaluated.
// When review finds a problem this script missed, add a check for it here.

import { parseColor, lum, ratio, stackOf, textColours, textHolders, needFor, describe, renderedSize } from './colour.js';
import { measurePanel } from './photo-probe.js';

const MIN_PX = 12;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const finish = () => {
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* ignore */ } });
  if (window.gsap) window.gsap.globalTimeline.getChildren(true, true, false).forEach((t) => { if (t.repeat() !== -1) t.progress(1); });
};

function smallText(panel) {
  const bad = [];
  const seen = new Set();
  textHolders(panel).forEach((el) => {
    const cs = getComputedStyle(el);
    if (Number(cs.opacity) === 0) return;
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
// Colour maths, text walking and compositing live in dev/colour.js
// SVG text drawn on a shape: the fill of the topmost earlier sibling shape
// (of the text or of one of its ancestors inside the svg) whose box holds it
function shapeBehind(el) {
  const t = el.getBoundingClientRect();
  for (let n = el; n && n instanceof SVGElement && n.tagName.toLowerCase() !== 'svg'; n = n.parentElement) {
    for (let s = n.previousElementSibling; s; s = s.previousElementSibling) {
      if (!/^(rect|circle|ellipse|path|polygon|g)$/i.test(s.tagName)) continue;
      const b = s.getBoundingClientRect();
      if (!(b.left <= t.left + 0.5 && b.right >= t.right - 0.5 && b.top <= t.top + 0.5 && b.bottom >= t.bottom - 0.5)) continue;
      const shape = s.tagName.toLowerCase() === 'g' ? [...s.querySelectorAll('rect,circle,ellipse,path,polygon')].pop() : s;
      if (!shape) continue;
      const cs = getComputedStyle(shape);
      if (cs.fill === 'none' || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const c = parseColor(cs.fill);
      if (!c) return { unparsed: cs.fill };
      const a = c[3] * (Number(cs.fillOpacity) || 0) * (Number(getComputedStyle(s).opacity) || 0) * (s === shape ? 1 : Number(cs.opacity));
      if (a <= 0) continue;
      return { fill: [c[0], c[1], c[2], a] };
    }
  }
  return null;
}
export function lowContrast(scope) {
  const bad = [];
  const seenKeys = new Set();
  const push = (k) => { if (!seenKeys.has(k)) { seenKeys.add(k); bad.push(k); } };
  textHolders(scope).forEach((el) => {
    if (el.closest('[data-contrast="by-design"], [aria-disabled="true"], :disabled')) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return;
    const stack = stackOf(el);
    // Fully transparent through its opacity chain: not visible
    if (lum(stack([255, 255, 255, 1], [0, 0, 0])) === lum(stack([0, 0, 0, 1], [0, 0, 0]))) return;
    const need = needFor(el);
    const tc = textColours(el);
    const shape = el instanceof SVGElement ? shapeBehind(el) : null;
    const unparsed = tc.unparsed || stack.unparsed || (shape && shape.unparsed);
    if (unparsed) { push(`${describe(el)} UNPARSED colour ${String(unparsed).slice(0, 40)} (reported, not passed)`); return; }
    const extra = shape ? shape.fill : null;
    const back = stack(null, null, extra);
    let worst = Infinity;
    tc.colours.forEach((c) => { worst = Math.min(worst, ratio(stack(c, null, extra), back)); });
    if (worst < need) push(`${describe(el)} ${worst.toFixed(2)}:1 (needs ${need})`);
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
    const textEls = textHolders(p).filter((el) => !el.closest('.photo-frame') && !el.closest('.viz'));
    p.querySelectorAll('.photo-frame').forEach((ph) => {
      if (!ph.querySelector('img')) return;
      const a = ph.getBoundingClientRect();
      textEls.forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) return;
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) (ph.dataset.photoOverlay === 'by-design' ? designed : hits).push(`${(el.className || el.tagName).toString().split(' ')[0]}@${Math.round(b.top)}-${Math.round(b.bottom)}`);
      });
      photos.push(`${p.id} photo ${Math.round(a.left)},${Math.round(a.top)} ${Math.round(a.width)}x${Math.round(a.height)}`);
    });
    const small = smallText(p);
    // Contrast at the first step (above) and at the last step; text over
    // photographs (page chrome included) measured by dev/photo-probe.js
    const contrast = lowContrast(p);
    const photoFail = [], unmeasured = [];
    const addPhoto = (rows, tag) => rows.forEach((r) => {
      if (r.clear) return;
      const k = r.unmeasured ? `${r.name} (${r.unmeasured})${tag}` : `${r.name} ${r.ratio.toFixed(2)}:1 (needs ${r.need})${tag}`;
      if (r.unmeasured) { if (!unmeasured.includes(k)) unmeasured.push(k); } else if (r.fail && !photoFail.includes(k)) photoFail.push(k);
    });
    addPhoto(await measurePanel(p), '');
    const entry = window.deck.panels && window.deck.panels.find((q) => q.el === p);
    const lastStep = (entry ? entry.steps : 1) - 1;
    if (lastStep > 0) {
      window.deck.goTo(p.id, lastStep, { immediate: true });
      await sleep(150); finish(); await sleep(60);
      lowContrast(p).forEach((k) => { if (!contrast.includes(k)) contrast.push(`${k} @last`); });
      addPhoto(await measurePanel(p), ' @last');
    }
    out.push(`${p.id}: ${Math.round(minT)}-${Math.round(maxB)}/${H}${over ? ' OVER' : ''} title ${fs}px x${lines}`
      + `${mr ? ` mount ${Math.round(mr.width)}x${Math.round(mr.height)}` : ''}`
      + `${hits.length ? ` PHOTO-TEXT FAIL [${hits.join(', ')}]` : ''}`
      + `${designed.length ? ` photo-under-text by design: ${designed.length} boxes (measured below)` : ''}`
      + `${small.length ? ` MIN-TEXT FAIL [${small.join('; ')}]` : ''}`
      + `${contrast.length ? ` CONTRAST FAIL [${contrast.join('; ')}]` : ''}`
      + `${photoFail.length ? ` PHOTO CONTRAST FAIL [${photoFail.join('; ')}]` : ''}`
      + `${unmeasured.length ? ` UNMEASURED [${unmeasured.join('; ')}]` : ''}`);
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
