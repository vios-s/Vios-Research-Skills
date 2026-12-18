// Dev only: what a reader sees where text meets a photograph, on any panel.
// Usage on index.html, in the console:
//   const p = await import('./dev/photo-probe.js');
//   await p.measurePanel(document.querySelector('#question'))   // one panel, as it is now
//   p.lines(await p.measureAll())                               // every panel, first and last step
//
// For every photograph (default selector 'img.photo', any frame) it
// evaluates the CSS masks of the img and of every ancestor up to the panel
// (linear-gradient layers with px, % or calc() stops, any mask-composite,
// times each element's opacity), samples the image through object-fit and
// object-position, blends each pixel with the page background by that mask
// alpha, puts every translucent backing between the photo and the text on
// top (the nav's and rail's backgrounds, a caption's veil), and measures the
// contrast of each text element's own colours (gradient text: every stop)
// over every pixel under its ink, on a 3px grid. Text checked: every text
// node in the panel outside the frame, plus the page chrome (.nav text,
// .rail__name, .rail__step), which floats over whatever panel is current.
//
// Result per element: { el, name, ratio (worst), need (4.5, or 3 for large
// text), fail, unmeasured }. An element is UNMEASURED (never a pass) when a
// mask layer cannot be evaluated (url() or radial masks, an unparsable stop),
// the image is not loaded or cannot be read, or a colour cannot be parsed.

import { parseColor, lum, ratioLum, pageBackground, stackOf, textColours, textHolders, inkRects, needFor, describe } from './colour.js';

/* ---------------------------- mask model ---------------------------- */
// Split on commas (or spaces) that are not inside parentheses
function splitTop(s, sep = ',') {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth === 0 && (sep === ' ' ? /\s/.test(ch) : ch === sep)) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
// A length along a gradient line of `len` px: N%, Npx, 0, calc(a + b - c)
function parseLen(str, len) {
  let s = str.trim();
  const calc = s.match(/^calc\((.*)\)$/);
  if (calc) s = calc[1];
  s = s.replace(/\(\s*/g, '').replace(/\s*\)/g, ''); // nested calc parentheses (sums only)
  const terms = s.match(/[+-]?\s*-?[\d.]+(?:e-?\d+)?(?:px|%)?/g);
  if (!terms || terms.join('').replace(/\s/g, '') !== s.replace(/\s/g, '')) return NaN;
  return terms.reduce((sum, t) => {
    const v = parseFloat(t.replace(/\s/g, ''));
    if (t.endsWith('%')) return sum + (v / 100) * len;
    return sum + v;
  }, 0);
}
const DIRS = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 };
// Returns (x, y) => alpha in the element's box (w x h), or null if unsupported
function gradientAlpha(str, w, h) {
  const m = str.match(/^(?:-webkit-)?linear-gradient\((.*)\)$/);
  if (!m) return null;
  const args = splitTop(m[1]);
  let angle = 180;
  if (/^(-?[\d.]+)deg$/.test(args[0])) angle = parseFloat(args.shift());
  else if (/^to /.test(args[0])) { if (!(args[0] in DIRS)) return null; angle = DIRS[args.shift()]; }
  const a = angle * Math.PI / 180;
  const sin = Math.sin(a), cos = Math.cos(a);
  const L = Math.abs(w * sin) + Math.abs(h * cos);
  const stops = [];
  for (const arg of args) {
    const parts = splitTop(arg, ' ');
    const col = parseColor(parts[0]);
    if (!col) return null;
    const pos = parts.slice(1).map((p) => parseLen(p, L));
    if (pos.some((p) => !Number.isFinite(p))) return null;
    if (!pos.length) stops.push({ a: col[3], p: null });
    pos.forEach((p) => stops.push({ a: col[3], p }));
  }
  if (!stops.length) return null;
  if (stops[0].p === null) stops[0].p = 0;
  if (stops[stops.length - 1].p === null) stops[stops.length - 1].p = L;
  for (let i = 1; i < stops.length; i++) {
    if (stops[i].p === null) { // spread unpositioned stops evenly
      let j = i; while (stops[j].p === null) j++;
      const p0 = stops[i - 1].p, p1 = stops[j].p;
      for (let k = i; k < j; k++) stops[k].p = p0 + (p1 - p0) * (k - i + 1) / (j - i + 1);
    }
    stops[i].p = Math.max(stops[i].p, stops[i - 1].p);
  }
  return (x, y) => {
    const t = (x - w / 2) * sin - (y - h / 2) * cos + L / 2;
    if (t <= stops[0].p) return stops[0].a;
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i].p) {
        const s0 = stops[i - 1], s1 = stops[i];
        return s1.p === s0.p ? s1.a : s0.a + (s1.a - s0.a) * (t - s0.p) / (s1.p - s0.p);
      }
    }
    return stops[stops.length - 1].a;
  };
}
const WEBKIT_OP = { 'source-over': 'add', 'source-in': 'intersect', 'source-out': 'subtract', xor: 'exclude' };
function composite(op, top, bottom) {
  switch (op) {
    case 'intersect': return top * bottom;
    case 'subtract': return top * (1 - bottom);
    case 'exclude': return top * (1 - bottom) + bottom * (1 - top);
    default: return top + bottom * (1 - top); // add
  }
}
// The mask of one element: { alpha(x, y) in viewport px, unmeasured }
function elementMask(el) {
  const cs = getComputedStyle(el);
  const img = cs.maskImage || cs.webkitMaskImage || 'none';
  if (!img || img === 'none') return null;
  const r = el.getBoundingClientRect();
  const layers = splitTop(img).map((s) => (s === 'none' ? () => 0 : gradientAlpha(s, r.width, r.height)));
  const bad = layers.findIndex((f) => !f);
  if (bad >= 0) return { unmeasured: `mask layer not evaluated on ${describe(el)}: ${splitTop(img)[bad].slice(0, 60)}` };
  let ops = cs.maskComposite ? splitTop(cs.maskComposite) : null;
  if (!ops || !ops.length) ops = splitTop(cs.webkitMaskComposite || 'source-over').map((o) => WEBKIT_OP[o] || 'add');
  return {
    alpha(x, y) {
      const lx = x - r.left, ly = y - r.top;
      if (lx < 0 || ly < 0 || lx > r.width || ly > r.height) return 0;
      let acc = layers[layers.length - 1](lx, ly);
      for (let i = layers.length - 2; i >= 0; i--) acc = composite(ops[i % ops.length], layers[i](lx, ly), acc);
      return acc;
    },
  };
}
// Mask and opacity of img and its ancestors up to `stop` (inclusive)
export function maskChain(img, stop = img.closest('[data-panel]') || document.body) {
  const parts = [];
  let opacity = 1;
  for (let n = img; n && n.nodeType === 1; n = n.parentElement) {
    const m = elementMask(n);
    if (m && m.unmeasured) return { unmeasured: m.unmeasured };
    if (m) parts.push(m);
    opacity *= Number(getComputedStyle(n).opacity);
    if (n === stop) break;
  }
  return { alpha: (x, y) => parts.reduce((a, m) => a * m.alpha(x, y), opacity) };
}

/* ----------------------------- pixels ----------------------------- */
// Image pixels by viewport position, through object-fit and object-position
export async function sampler(img) {
  if (!img.complete || !img.naturalWidth) {
    try { await img.decode(); } catch { return { unmeasured: `image not loaded: ${img.currentSrc || img.getAttribute('src') || '(no src)'}` }; }
  }
  const box = img.getBoundingClientRect();
  const cs = getComputedStyle(img);
  const nw = img.naturalWidth, nh = img.naturalHeight;
  const fit = cs.objectFit;
  const sx = box.width / nw, sy = box.height / nh;
  const scale = fit === 'cover' ? Math.max(sx, sy) : fit === 'contain' ? Math.min(sx, sy) : null;
  const dw = scale ? nw * scale : box.width, dh = scale ? nh * scale : box.height;
  const pos = splitTop(cs.objectPosition, ' ');
  const off = (v, free) => (v.endsWith('%') ? free * parseFloat(v) / 100 : parseFloat(v) || 0);
  const ox = box.left + off(pos[0] || '50%', box.width - dw);
  const oy = box.top + off(pos[1] || '50%', box.height - dh);
  const W = Math.min(1200, nw), H = Math.max(1, Math.round(W * nh / nw));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, W, H);
  let d;
  try { d = g.getImageData(0, 0, W, H).data; } catch { return { unmeasured: 'canvas is tainted: serve the image from the same origin' }; }
  return {
    box,
    // [r, g, b, a] or null outside the drawn image (or clipped by the box)
    rgbaAt(x, y) {
      if (x < box.left || y < box.top || x >= box.right || y >= box.bottom) return null;
      const u = Math.floor((x - ox) / dw * W), v = Math.floor((y - oy) / dh * H);
      if (u < 0 || v < 0 || u >= W || v >= H) return null;
      const i = (v * W + u) * 4;
      return [d[i], d[i + 1], d[i + 2], d[i + 3] / 255];
    },
  };
}

// What the reader sees at (x, y) from a photo: pixel times mask alpha over
// the page background
export function photoPoint(px, a, base) {
  const al = px[3] * a;
  return [0, 1, 2].map((i) => px[i] * al + base[i] * (1 - al));
}

/* --------------------------- measurement --------------------------- */
export const CHROME = '.nav, .rail__name, .rail__step';

// Text elements to check against the photos of `panel`
function candidates(panel, frames, chrome) {
  const optOut = (el) => el.closest('[data-contrast="by-design"], [aria-disabled="true"]');
  const els = textHolders(panel).filter((el) => !frames.some((f) => f.contains(el)) && !optOut(el));
  if (chrome) document.querySelectorAll(chrome).forEach((c) => textHolders(c).forEach((el) => els.includes(el) || optOut(el) || els.push(el)));
  return els;
}

export async function measurePanel(panel, { photos = 'img.photo', chrome = CHROME, step = 3 } = {}) {
  const base = pageBackground();
  const imgs = [...panel.querySelectorAll(photos)].filter((i) => {
    const r = i.getBoundingClientRect();
    return r.width && r.height && getComputedStyle(i).visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight;
  });
  const results = [];
  if (!imgs.length) return results;
  const frames = imgs.map((i) => i.closest('.photo-frame') || i);
  const shots = [];
  for (const img of imgs) {
    const chain = maskChain(img, img.closest('[data-panel]') || document.body);
    const smp = chain.unmeasured ? chain : await sampler(img);
    shots.push({ img, chain, smp, unmeasured: chain.unmeasured || smp.unmeasured });
  }
  for (const el of candidates(panel, frames, chrome)) {
    const rects = inkRects(el).filter((b) => b.bottom > 0 && b.top < innerHeight);
    const over = shots.filter((s) => {
      const b = s.img.getBoundingClientRect();
      return rects.some((r) => r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom);
    });
    if (!over.length) continue;
    const name = describe(el);
    const need = needFor(el);
    const unm = over.find((s) => s.unmeasured);
    const tc = textColours(el);
    if (unm || tc.unparsed) { results.push({ el, name, need, ratio: null, fail: true, unmeasured: unm ? unm.unmeasured : `colour not parsed: ${tc.unparsed}` }); continue; }
    if (!tc.colours.length) continue;
    // Everything between the photo and the text: the text element's own
    // ancestors up to the panel (chrome: up to body), as one fixed overlay
    const stack = stackOf(el, { stop: panel.contains(el) ? panel : document.body });
    if (stack.unparsed) { results.push({ el, name, need, ratio: null, fail: true, unmeasured: `colour not parsed: ${stack.unparsed}` }); continue; }
    let worst = Infinity;
    for (const r of rects) {
      for (let x = r.left + 1; x < r.right; x += step) {
        for (let y = r.top + 1; y < r.bottom; y += step) {
          let bgRgb = null;
          for (const s of over) { // topmost photo wins (document order)
            const px = s.smp.rgbaAt(x, y);
            if (!px) continue;
            const a = s.chain.alpha(x, y);
            if (a <= 0) continue;
            bgRgb = photoPoint(px, a, bgRgb || base);
          }
          if (!bgRgb) continue;
          const lb = lum(stack(null, bgRgb));
          for (const c of tc.colours) {
            const fg = stack(c, bgRgb);
            worst = Math.min(worst, ratioLum(lum(fg), lb));
          }
        }
      }
    }
    // Ink only over fully masked pixels: measured, and clear of the photo
    if (worst === Infinity) { results.push({ el, name, need, ratio: null, clear: true, fail: false, unmeasured: null }); continue; }
    results.push({ el, name, need, ratio: Math.round(worst * 100) / 100, fail: worst < need, unmeasured: null });
  }
  return results;
}

// Every panel at its first and last step; worst ratio per element
export async function measureAll({ settle = 250 } = {}) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = [];
  for (const p of document.querySelectorAll('[data-panel]')) {
    const entry = window.deck && window.deck.panels && window.deck.panels.find((q) => q.el === p);
    const steps = entry ? [0, entry.steps - 1].filter((v, i, a) => a.indexOf(v) === i) : [0];
    for (const s of steps) {
      if (window.deck) window.deck.goTo(p.id, s, { immediate: true });
      await sleep(settle);
      for (const r of await measurePanel(p)) out.push({ panel: p.id, step: s, ...r });
    }
  }
  return out;
}

export const lines = (rows) => rows.map((r) => `${r.panel}@${r.step} ${r.name}: ${r.unmeasured ? `UNMEASURED (${r.unmeasured})` : r.clear ? 'clear (no visible photo pixel under the ink)' : `${r.ratio.toFixed(2)}:1 (needs ${r.need})${r.fail ? ' FAIL' : ''}`}`).join('\n');
