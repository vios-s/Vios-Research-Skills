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
// Options (all optional):
//   threshold  luminance 0..1 above which a visible pixel counts as lit
//              (default 0.25)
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
//              lines, sub, actions, byline, scroll cue, nav) to a visible lit
//              photo pixel; negative means a lit pixel is under a text box;
//              null means no lit pixel at all. Target: 24 or more
//   subject    whether the subject region is inside the crop, and the share
//              of it at half mask strength or more
//   labels     label boxes overlapping text boxes, and the smallest gap

const ramp = (v, a, b) => (v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a));

function readSubject(img, subject) {
  if (subject) return subject;
  const raw = img.dataset.subject;
  if (!raw) return null;
  const [x0, y0, x1, y1] = raw.split(',').map(Number);
  return [x0, y0, x1, y1].every(Number.isFinite) ? { x0, y0, x1, y1 } : null;
}

export async function probe({ threshold = 0.25, subject = null, labels = '', panel: sel = '.panel--hero' } = {}) {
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
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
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
  const lumAt = (x, y) => {
    const u = Math.floor((x - ox) / dw * W), v = Math.floor((y - oy) / dh * H);
    if (u < 0 || v < 0 || u >= W || v >= H) return 0;
    const i = (v * W + u) * 4;
    return (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
  };

  // Visible lit pixels on a 4px grid
  const STEP = 4;
  const lit = [];
  let visArea = 0, halfArea = 0;
  const x0 = Math.max(0, mbox.left), x1 = Math.min(VW, mbox.right), y0 = Math.max(0, mbox.top), y1 = Math.min(VH, mbox.bottom);
  for (let x = x0; x < x1; x += STEP) {
    for (let y = y0; y < y1; y += STEP) {
      const a = alpha(x, y);
      visArea += STEP * STEP; if (a >= 0.5) halfArea += STEP * STEP;
      if (a > 0 && lumAt(x, y) * a > threshold) lit.push([x, y]);
    }
  }

  // Text boxes (ink rectangles for text, element boxes for controls)
  const boxes = [];
  const ink = (el, name) => {
    const rg = document.createRange(); rg.selectNodeContents(el);
    [...rg.getClientRects()].forEach((b) => b.width && b.height && boxes.push({ name, b }));
  };
  panel.querySelectorAll('.hero__eyebrow, .hero__line, .hero__sub, .hero__byline').forEach((el) => ink(el, el.className.split(' ')[0]));
  panel.querySelectorAll('.hero__actions > *, .scroll-cue').forEach((el) => boxes.push({ name: el.className.split(' ')[0], b: el.getBoundingClientRect() }));
  const nav = document.querySelector('.nav');
  if (nav) boxes.push({ name: 'nav', b: nav.getBoundingClientRect() });
  let clearance = Infinity, worst = '';
  boxes.forEach(({ name, b }) => {
    lit.forEach(([x, y]) => {
      const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom);
      const dist = dx || dy ? Math.hypot(dx, dy) : -1;
      if (dist < clearance) { clearance = dist; worst = name; }
    });
  });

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
    vw: VW, vh: VH, lang: document.documentElement.lang,
    box: `${Math.round(mbox.left)},${Math.round(mbox.top)} ${Math.round(mbox.width)}x${Math.round(mbox.height)}`,
    areaPct: Math.round(visArea / (VW * VH) * 1000) / 10,
    halfPct: Math.round(halfArea / (VW * VH) * 1000) / 10,
    h1Lines: tops.size,
    clearance: clearance === Infinity ? null : Math.round(clearance), worst,
    subject: subj,
    labelHits, labelGap,
    objectPosition: getComputedStyle(img).objectPosition,
  };
}

export const line = (r) => r.error ? `error: ${r.error}` : [
  `${r.vw}x${r.vh}`, r.lang, 'box', r.box, 'area', `${r.areaPct}%`, `(half ${r.halfPct}%)`,
  'h1', r.h1Lines, 'clr', r.clearance, r.worst,
  'subject', r.subject ? `${r.subject.inCrop} ${r.subject.visiblePct}%` : '-',
  'lbl', r.labelHits, r.labelGap, r.objectPosition,
].join(' ');
