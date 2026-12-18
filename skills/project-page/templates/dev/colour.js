// Dev only: colour helpers shared by dev/audit.js, dev/photo-probe.js and
// dev/hero-probe.js. Colours are [r, g, b, a] with r, g, b in 0..255 and
// a in 0..1. A colour the parser cannot read is returned as null, and the
// tools report it (UNPARSED), never pass it.

export function parseColor(s) {
  if (!s) return null;
  if (s === 'transparent') return [0, 0, 0, 0];
  let m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)));
    if (v.length < 3 || v.some((x) => !Number.isFinite(x))) return null;
    return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
  }
  m = s.match(/^color\(srgb\s+([^)]+)\)$/);
  if (m) {
    const v = m[1].split(/[\s/]+/).filter(Boolean).map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)));
    if (v.length < 3 || v.some((x) => !Number.isFinite(x))) return null;
    return [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1];
  }
  return null;
}

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const ratioLum = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
export const ratio = (a, b) => ratioLum(lum(a), lum(b));
// Straight-alpha fg over an opaque bg
export const over = (fg, a, bg) => [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));

// The page's own background (body, else html, else black)
export function pageBackground() {
  let base = parseColor(getComputedStyle(document.body).backgroundColor);
  if (!base || base[3] < 1) base = parseColor(getComputedStyle(document.documentElement).backgroundColor);
  if (!base || base[3] < 1) base = [0, 0, 0, 1];
  return base.slice(0, 3);
}

// Premultiplied compositing: p = [r*a, g*a, b*a, a]
const pm = (c) => [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]];
const pmOver = (top, bottom) => [0, 1, 2, 3].map((i) => top[i] + bottom[i] * (1 - top[3]));

// What a reader sees at one point of el: `leaf` (a colour drawn by el, or
// null for el's background only) composited through every ancestor's
// background and opacity, the way the browser groups them (a parent's
// opacity applies to its background and its children together), down to
// `stop` (exclusive, default: the root), then over `base` (an opaque rgb,
// default: the page background). `extra` is an optional colour drawn right
// under the leaf (an SVG shape behind SVG text).
// stackOf() reads the styles once and returns (leaf, base, extra) => rgb;
// seen() is the one-shot form returning { rgb, unparsed }.
export function stackOf(el, { stop = null } = {}) {
  const ops = []; // bottom-up list of { bg } or { o }
  let unparsed = null;
  for (let n = el; n && n.nodeType === 1 && n !== stop; n = n.parentElement) {
    const cs = getComputedStyle(n);
    const isSvgInner = n instanceof SVGElement && n.tagName.toLowerCase() !== 'svg';
    if (!isSvgInner) {
      const bg = parseColor(cs.backgroundColor);
      if (!bg) unparsed = unparsed || cs.backgroundColor;
      else if (bg[3] > 0) ops.push({ bg: pm(bg) });
    }
    const o = Number(cs.opacity);
    if (o < 1) ops.push({ o });
  }
  const fn = (leaf, base, extra = null) => {
    let cur = leaf ? pm(leaf) : [0, 0, 0, 0];
    if (extra) cur = pmOver(cur, pm(extra));
    for (const op of ops) cur = op.bg ? pmOver(cur, op.bg) : cur.map((v) => v * op.o);
    const b = base || pageBackground();
    return [0, 1, 2].map((i) => cur[i] + b[i] * (1 - cur[3]));
  };
  fn.unparsed = unparsed;
  return fn;
}
export function seen(el, leaf, { stop = null, base = null, extra = null } = {}) {
  const f = stackOf(el, { stop });
  return { rgb: f(leaf, base, extra), unparsed: f.unparsed };
}

// Text colours an element draws: SVG fill (with fill-opacity), the stops of
// a background-clip: text gradient (on el or an ancestor), else the text
// fill colour or colour. Returns { colours: [rgba...], unparsed }.
export function textColours(el, cs = getComputedStyle(el)) {
  if (el instanceof SVGElement) {
    const c = parseColor(cs.fill);
    if (!c) return { colours: [], unparsed: cs.fill };
    const fo = Number(cs.fillOpacity);
    return { colours: [[c[0], c[1], c[2], c[3] * (Number.isFinite(fo) ? fo : 1)]], unparsed: null };
  }
  const fill = parseColor(cs.webkitTextFillColor);
  if (fill && fill[3] === 0) {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const ncs = getComputedStyle(n);
      if (ncs.backgroundImage.includes('gradient') && (ncs.webkitBackgroundClip === 'text' || ncs.backgroundClip === 'text')) {
        const raw = ncs.backgroundImage.match(/rgba?\([^)]+\)|color\([^)]+\)|oklch\([^)]+\)|oklab\([^)]+\)|lab\([^)]+\)|lch\([^)]+\)|hsla?\([^)]+\)/g) || [];
        const cols = raw.map(parseColor);
        const bad = raw.find((r, i) => !cols[i]);
        return { colours: cols.filter(Boolean), unparsed: bad || (raw.length ? null : ncs.backgroundImage) };
      }
    }
    return { colours: [], unparsed: null }; // transparent text: nothing drawn
  }
  if (fill && fill[3] > 0) return { colours: [fill], unparsed: null };
  const c = parseColor(cs.color);
  return c ? { colours: [c], unparsed: null } : { colours: [], unparsed: cs.color };
}

// Every element that directly holds visible text in scope (TreeWalker over
// text nodes; each parent once). Skips .sr-only, display: none and
// visibility: hidden.
export function textHolders(scope, { skip = '.sr-only' } = {}) {
  const out = new Set();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || out.has(el) || (skip && el.closest(skip))) continue;
    if (el.closest('script, style, noscript, template, title')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    out.add(el);
  }
  return [...out];
}

// Ink rectangles of an element's own text nodes (not its children's)
export function inkRects(el) {
  const rects = [];
  el.childNodes.forEach((n) => {
    if (n.nodeType !== 3 || !n.data.trim()) return;
    const rg = document.createRange(); rg.selectNodeContents(n);
    [...rg.getClientRects()].forEach((b) => b.width && b.height && rects.push(b));
  });
  return rects;
}

// Rendered font size in CSS pixels, SVG scaling included
export function renderedSize(el) {
  const fs = parseFloat(getComputedStyle(el).fontSize);
  if (el instanceof SVGElement && el.getScreenCTM) {
    const m = el.getScreenCTM();
    if (m) return fs * Math.hypot(m.a, m.b);
  }
  return fs;
}
// WCAG large text: 24px, or 18.66px bold
export function needFor(el) {
  const px = renderedSize(el);
  const w = Number(getComputedStyle(el).fontWeight) || 400;
  return px >= 24 || (px >= 18.66 && w >= 700) ? 3 : 4.5;
}

export const describe = (el) => `${el.tagName.toLowerCase()}${el.classList && el.classList[0] ? `.${el.classList[0]}` : ''} "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)}"`;
