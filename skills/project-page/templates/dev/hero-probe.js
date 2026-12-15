// Dev only: measures the hero composition with whatever image the hero uses.
// Usage in the browser console on index.html (deck or flow):
//   const m = await import('./dev/hero-probe.js');
//   m.line(await m.probe())                                  // one line
//   await m.probe({ subject: { x0: 0.5, x1: 0.9, y0: 0.1, y1: 0.7 } })
//
// The photograph is drawn to a canvas, mapped through object-fit: cover and
// the computed object-position, and multiplied by the box's mask as written
// in css/base.css (desktop, 768px and wider): the left fade over 14 percent
// of the box width, intersected with the union of (a) the long top fade,
// clear over --hero-overlap + 24px and full 12 percent of the box height
// later, and (b) right of --hero-clear-x (headline ink + 24px), a 48px top
// fade. Keep this model in step with the CSS if you change the mask.
//
// The rule works in either theme: a visible photo pixel fails when, blended
// with the page background through the mask, it would drop a text box's
// contrast below minContrast against that box's own text colour (gradient
// text: its weakest stop). Light text over bright pixels fails on the dark
// theme; dark text over dark or busy pixels fails on the light theme.
//
// Options (all optional):
//   minContrast  contrast every text box must keep against any photo pixel
//              within the clearance (default 4.5)
//   subject    the part of the picture that must stay in view, as fractions
//              of the image { x0, x1, y0, y1 }. Falls back to the hero img's
//              data-subject="x0,y0,x1,y1" attribute; skipped if neither.
//   labels     CSS selector for extra elements inside the hero (for example
//              labels drawn by a backdrop viz) to test against the text boxes
//   panel      CSS selector of the hero panel (default '.panel--hero')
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

const ramp = (v, a, b) => (v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a));
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const relLum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
function parseColor(s) {
  let m = s && s.match(/^rgba?\(([^)]+)\)/);
  if (m) { const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
  m = s && s.match(/^color\(srgb\s+([^)]+)\)/);
  if (m) { const v = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat); return [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1]; }
  return null;
}
// Relative luminances of the colours a text element shows (gradient stops
// for background-clip: text, otherwise its colour)
function textLums(el) {
  const cs = getComputedStyle(el);
  const fill = parseColor(cs.webkitTextFillColor);
  if (fill && fill[3] === 0) {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const ncs = getComputedStyle(n);
      if (ncs.backgroundImage.includes('gradient') && (ncs.webkitBackgroundClip === 'text' || ncs.backgroundClip === 'text')) {
        return (ncs.backgroundImage.match(/rgba?\([^)]+\)|color\(srgb[^)]+\)/g) || []).map(parseColor).filter(Boolean).map((c) => relLum(c[0], c[1], c[2]));
      }
    }
  }
  const c = fill && fill[3] > 0 ? fill : parseColor(cs.color);
  return c ? [relLum(c[0], c[1], c[2])] : [];
}

function readSubject(img, subject) {
  if (subject) return subject;
  const raw = img.dataset.subject;
  if (!raw) return null;
  const [x0, y0, x1, y1] = raw.split(',').map(Number);
  return [x0, y0, x1, y1].every(Number.isFinite) ? { x0, y0, x1, y1 } : null;
}

export async function probe({ minContrast = 4.5, subject = null, labels = '', panel: sel = '.panel--hero' } = {}) {
  const panel = document.querySelector(sel);
  if (!panel) return { error: `no ${sel}` };
  const media = panel.querySelector('.hero__media');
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

  // Canvas copy (an SVG needs an explicit size; same origin, so no taint)
  const W = 800, H = Math.max(1, Math.round(W * nh / nw));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = getComputedStyle(document.body).backgroundColor; g.fillRect(0, 0, W, H); // transparent image areas show the page
  g.drawImage(img, 0, 0, W, H);
  let d;
  try { d = g.getImageData(0, 0, W, H).data; } catch { return { error: 'canvas is tainted: serve the image from the same origin' }; }

  const overlap = parseFloat(getComputedStyle(media).getPropertyValue('--hero-overlap')) || 0;
  const desktop = VW >= 768;
  const clearX = parseFloat(media.style.getPropertyValue('--hero-clear-x'));
  const alpha = (x, y) => {
    if (!desktop) return 1;
    const bx = x - mbox.left, by = y - mbox.top;
    const A = ramp(bx, 0, mbox.width * 0.14);
    const B = ramp(by, overlap + 24, overlap + 24 + mbox.height * 0.12);
    const C = ramp(by, 0, 48);
    const D = Number.isFinite(clearX) ? ramp(bx, clearX, clearX + 64) : 0;
    const cd = C * D;
    return A * (B + cd * (1 - B));
  };
  // Page background, for blending masked pixels
  const pageBg = parseColor(getComputedStyle(document.body).backgroundColor) || [0, 0, 0, 1];
  const rgbAt = (x, y) => {
    const u = Math.floor((x - ox) / dw * W), v = Math.floor((y - oy) / dh * H);
    if (u < 0 || v < 0 || u >= W || v >= H) return null;
    const i = (v * W + u) * 4;
    return [d[i], d[i + 1], d[i + 2]];
  };

  // Text boxes (ink rectangles for text, element boxes for controls), each
  // with the luminances of its own text colours
  const boxes = [];
  const ink = (el, name) => {
    const lums = textLums(el);
    const rg = document.createRange(); rg.selectNodeContents(el);
    [...rg.getClientRects()].forEach((b) => b.width && b.height && boxes.push({ name, b, lums }));
  };
  panel.querySelectorAll('.hero__eyebrow, .hero__line, .hero__sub, .hero__byline').forEach((el) => ink(el, el.className.split(' ')[0]));
  // A control with its own opaque fill (the primary button) keeps its text
  // contrast on that fill; what the photo can spoil is the fill's edge, so it
  // is tested as a graphic: fill colour against the pixel at 3:1
  panel.querySelectorAll('.hero__actions > *, .scroll-cue').forEach((el) => {
    const fill = parseColor(getComputedStyle(el).backgroundColor);
    const name = el.className.split(' ')[0], b = el.getBoundingClientRect();
    if (fill && fill[3] >= 0.99) boxes.push({ name, b, lums: [relLum(fill[0], fill[1], fill[2])], min: 3 });
    else boxes.push({ name, b, lums: textLums(el.querySelector('span') || el) });
  });
  const nav = document.querySelector('.nav');
  if (nav) boxes.push({ name: 'nav', b: nav.getBoundingClientRect(), lums: textLums(nav.querySelector('.nav__link') || nav) });

  // Visible pixels on a 4px grid; a pixel fails for a box when its colour,
  // blended over the page background by the mask, drops that box's contrast
  // below minContrast
  const STEP = 4;
  let visArea = 0, halfArea = 0, failing = 0;
  let clearance = Infinity, worst = '';
  const x0 = Math.max(0, mbox.left), x1 = Math.min(VW, mbox.right), y0 = Math.max(0, mbox.top), y1 = Math.min(VH, mbox.bottom);
  for (let x = x0; x < x1; x += STEP) {
    for (let y = y0; y < y1; y += STEP) {
      const a = alpha(x, y);
      visArea += STEP * STEP; if (a >= 0.5) halfArea += STEP * STEP;
      if (a <= 0) continue;
      const c = rgbAt(x, y);
      if (!c) continue;
      const pl = relLum(c[0] * a + pageBg[0] * (1 - a), c[1] * a + pageBg[1] * (1 - a), c[2] * a + pageBg[2] * (1 - a));
      let any = false;
      boxes.forEach(({ name, b, lums, min }) => {
        if (!lums.some((l) => contrast(l, pl) < (min || minContrast))) return;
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
      boxes.forEach(({ name, b: t }) => {
        if (name === 'nav') return;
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
