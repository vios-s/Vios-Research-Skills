// Dev only: measures the hero composition with whatever image the hero uses.
// Usage in the browser console on index.html (deck or flow):
//   const m = await import('./dev/hero-probe.js');
//   m.line(await m.probe())                                  // one line
//   await m.probe({ subject: { x0: 0.5, x1: 0.9, y0: 0.1, y1: 0.7 } })
//
// The photograph is sampled through object-fit and object-position and
// multiplied by its masks, read from the computed CSS of the img and every
// ancestor (dev/photo-probe.js evaluates every linear-gradient layer and
// mask-composite, so the model cannot drift from css/base.css; a mask it
// cannot evaluate makes the probe return UNMEASURED, never a pass).
//
// The rule works in either theme: a visible photo pixel fails when, blended
// with the page background through the mask and seen through any backing
// between it and the text (the nav's and the rail's), it would drop a text
// box below its need (4.5:1, 3:1 for large text) against that box's own
// colours: every gradient stop, and every descendant with its own colour
// (the accent phrase) as its own box. Text boxes: the hero's eyebrow,
// headline, sub, byline, actions and scroll cue, the nav, and the rail's
// current panel name and step (.rail__name, .rail__step). Light text over bright pixels fails on the dark
// theme; dark text over dark or busy pixels fails on the light theme.
//
// Options (all optional):
//   minContrast  contrast every text box must keep against any photo pixel
//              within the clearance (default 4.5, 3 for large text; any
//              other value applies to every box)
//   subject    the part of the picture that must stay in view, as fractions
//              of the image { x0, x1, y0, y1 }. Falls back to the hero img's
//              data-subject="x0,y0,x1,y1" attribute; skipped if neither.
//   labels     CSS selector for extra elements inside the hero (for example
//              labels drawn by a backdrop viz) to test against the text boxes
//   panel      CSS selector of the hero panel (default '.panel--hero')
//   frame      CSS selector of the photo frame in it (default '.hero__media';
//              any frame works, its masks are read from the CSS). For text
//              over the photographs of every other panel use
//              dev/photo-probe.js (dev/audit.js runs it)
//
// Reports:
//   box        the photo box (left, top, width x height)
//   areaPct    box area inside the viewport as a percent of the viewport;
//   halfPct    the percent where the mask is at least half strength (the
//              "visible photo area"; aim for at least 27)
//   h1Lines    number of rendered headline lines
//   clearance  smallest distance in px from any text box (eyebrow, headline
//              lines, sub, actions, byline, scroll cue, nav) to a visible
//              photo pixel that fails the contrast rule for that box;
//              negative means such a pixel is under the text; null means no
//              pixel fails anywhere. Target: 24 or more
//   theme      the theme measured (run the probe in both)
//   subject    whether the subject region is inside the crop, and the share
//              of it at half mask strength or more
//   labels     label boxes overlapping text boxes, and the smallest gap

import { parseColor, lum, ratioLum, pageBackground, stackOf, textColours, textHolders, inkRects, needFor } from './colour.js';
import { maskChain, sampler, photoPoint } from './photo-probe.js';

function readSubject(img, subject) {
  if (subject) return subject;
  const raw = img.dataset.subject;
  if (!raw) return null;
  const [x0, y0, x1, y1] = raw.split(',').map(Number);
  return [x0, y0, x1, y1].every(Number.isFinite) ? { x0, y0, x1, y1 } : null;
}

export async function probe({ minContrast = 4.5, subject = null, labels = '', panel: sel = '.panel--hero', frame = '.hero__media' } = {}) {
  const panel = document.querySelector(sel);
  if (!panel) return { error: `no ${sel}` };
  const media = panel.querySelector(frame);
  const img = media && media.querySelector('img');
  if (!img) return { error: 'no hero image' };
  if (!img.complete || !img.naturalWidth) {
    try { await img.decode(); } catch { return { error: 'image not loaded' }; }
  }
  const VW = innerWidth, VH = innerHeight;
  const box = img.getBoundingClientRect();
  const mbox = media.getBoundingClientRect();
  const nw = img.naturalWidth, nh = img.naturalHeight;
  const scale = Math.max(box.width / nw, box.height / nh); // cover
  const dw = nw * scale, dh = nh * scale;
  const pos = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  const ox = box.left + (box.width - dw) * pos[0];
  const oy = box.top + (box.height - dh) * pos[1];

  // Pixels and mask: the same model as dev/photo-probe.js, read from the
  // computed CSS (every mask layer of the img and its ancestors), so this
  // probe never drifts from base.css
  const chain = maskChain(img, panel);
  if (chain.unmeasured) return { error: `UNMEASURED: ${chain.unmeasured}` };
  const smp = await sampler(img);
  if (smp.unmeasured) return { error: `UNMEASURED: ${smp.unmeasured}` };
  const alpha = chain.alpha;
  const base = pageBackground();

  // Text boxes: the ink of every element holding text in the hero's text
  // (an accent phrase with its own colour is its own box), the nav and the
  // rail's current panel name, each with its colours and the backings
  // between it and the photo (stackOf)
  const boxes = [];
  const addText = (scope, stop, chrome = false) => textHolders(scope).forEach((el) => {
    if (el.closest('[data-contrast="by-design"]')) return;
    const tc = textColours(el);
    if (!tc.colours.length && !tc.unparsed) return;
    const stack = stackOf(el, { stop });
    const name = (el.classList[0] || el.tagName.toLowerCase());
    const need = minContrast === 4.5 ? needFor(el) : minContrast; // default: 4.5, 3 for large text
    inkRects(el).forEach((b) => boxes.push({ name, b, colours: tc.colours, stack, need, chrome, unparsed: tc.unparsed || stack.unparsed }));
  });
  panel.querySelectorAll('.hero__eyebrow, .hero__title, .hero__sub, .hero__byline, .scroll-cue').forEach((el) => addText(el, panel));
  // A control with its own opaque fill (the primary button) keeps its text
  // contrast on that fill; what the photo can spoil is the fill's edge, so it
  // is tested as a graphic: fill colour against the pixel at 3:1
  panel.querySelectorAll('.hero__actions > *').forEach((el) => {
    const fill = parseColor(getComputedStyle(el).backgroundColor);
    if (fill && fill[3] >= 0.99) boxes.push({ name: el.classList[0] || 'action', b: el.getBoundingClientRect(), colours: [fill], stack: (leaf, bg) => (leaf ? leaf.slice(0, 3) : bg), need: 3 });
    else addText(el, panel);
  });
  document.querySelectorAll('.nav, .rail__name, .rail__step').forEach((el) => addText(el, document.body, true));
  const unparsedBox = boxes.find((x) => x.unparsed);
  if (unparsedBox) return { error: `UNMEASURED: colour not parsed on ${unparsedBox.name}: ${unparsedBox.unparsed}` };

  // Visible pixels on a 4px grid; a pixel fails for a box when the pixel,
  // blended over the page background by the mask and seen through the
  // box's backings, drops one of the box's colours below its need
  const STEP = 4;
  let visArea = 0, halfArea = 0, failing = 0;
  let clearance = Infinity, worst = '';
  const x0 = Math.max(0, mbox.left), x1 = Math.min(VW, mbox.right), y0 = Math.max(0, mbox.top), y1 = Math.min(VH, mbox.bottom);
  for (let x = x0; x < x1; x += STEP) {
    for (let y = y0; y < y1; y += STEP) {
      const a = alpha(x, y);
      visArea += STEP * STEP; if (a >= 0.5) halfArea += STEP * STEP;
      if (a <= 0) continue;
      const px = smp.rgbaAt(x, y);
      if (!px) continue;
      const bg = photoPoint(px, a, base);
      let any = false;
      boxes.forEach(({ name, b, colours, stack, need }) => {
        const lb = lum(stack(null, bg));
        if (!colours.some((c) => ratioLum(lum(stack(c, bg)), lb) < need)) return;
        any = true;
        const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom);
        const dist = dx || dy ? Math.hypot(dx, dy) : -1;
        if (dist < clearance) { clearance = dist; worst = name; }
      });
      if (any) failing++;
    }
  }

  // Headline lines
  const tops = new Set();
  panel.querySelectorAll('.hero__line').forEach((el) => {
    const rg = document.createRange(); rg.selectNodeContents(el);
    [...rg.getClientRects()].forEach((b) => b.width > 4 && tops.add(Math.round(b.top / 8)));
  });

  // Subject region
  const S = readSubject(img, subject);
  let subj = null;
  if (S) {
    const sx0 = ox + S.x0 * dw, sx1 = ox + S.x1 * dw, sy0 = oy + S.y0 * dh, sy1 = oy + S.y1 * dh;
    const inCrop = sx0 >= mbox.left - 0.5 && sx1 <= Math.min(mbox.right, VW) + 0.5 && sy0 >= mbox.top - 0.5 && sy1 <= Math.min(mbox.bottom, VH) + 0.5;
    let n = 0, half = 0;
    for (let x = sx0; x < sx1; x += STEP) for (let y = sy0; y < sy1; y += STEP) {
      n++;
      const inside = x >= mbox.left && x <= Math.min(mbox.right, VW) && y >= mbox.top && y <= Math.min(mbox.bottom, VH);
      if (inside && alpha(x, y) >= 0.5) half++;
    }
    subj = { inCrop, visiblePct: n ? Math.round(half / n * 100) : 0, rect: `${Math.round(sx0)},${Math.round(sy0)}-${Math.round(sx1)},${Math.round(sy1)}` };
  }

  // Optional labels against the text boxes
  let labelHits = 0, labelGap = null;
  if (labels) {
    let gap = Infinity;
    panel.querySelectorAll(labels).forEach((el) => {
      const l = el.getBoundingClientRect(); if (!l.width) return;
      boxes.forEach(({ b: t, chrome }) => {
        if (chrome) return;
        const dx = Math.max(0, t.left - l.right, l.left - t.right), dy = Math.max(0, t.top - l.bottom, l.top - t.bottom);
        if (!dx && !dy) labelHits++;
        gap = Math.min(gap, Math.hypot(dx, dy));
      });
    });
    labelGap = gap === Infinity ? null : Math.round(gap);
  }

  return {
    vw: VW, vh: VH, lang: document.documentElement.lang, theme: document.documentElement.getAttribute('data-theme') || 'dark',
    box: `${Math.round(mbox.left)},${Math.round(mbox.top)} ${Math.round(mbox.width)}x${Math.round(mbox.height)}`,
    areaPct: Math.round(visArea / (VW * VH) * 1000) / 10,
    halfPct: Math.round(halfArea / (VW * VH) * 1000) / 10,
    h1Lines: tops.size,
    clearance: clearance === Infinity ? null : Math.round(clearance), worst,
    failCells: failing, // 4px cells that would fail next to some text box (anywhere in the box)
    subject: subj,
    labelHits, labelGap,
    objectPosition: getComputedStyle(img).objectPosition,
  };
}

export const line = (r) => r.error ? `error: ${r.error}` : [
  `${r.vw}x${r.vh}`, r.lang, r.theme, 'box', r.box, 'area', `${r.areaPct}%`, `(half ${r.halfPct}%)`,
  'h1', r.h1Lines, 'clr', r.clearance, r.worst,
  'subject', r.subject ? `${r.subject.inCrop} ${r.subject.visiblePct}%` : '-',
  'lbl', r.labelHits, r.labelGap, r.objectPosition,
].join(' ');
