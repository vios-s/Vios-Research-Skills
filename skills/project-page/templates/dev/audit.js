// Dev only: layout audit for the deck. On index.html, in the console:
//   await import('./dev/audit.js').then(m => m.both())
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
    out.push(`${p.id}: ${Math.round(minT)}-${Math.round(maxB)}/${H}${over ? ' OVER' : ''} title ${fs}px x${lines}`
      + `${mr ? ` mount ${Math.round(mr.width)}x${Math.round(mr.height)}` : ''}`
      + `${hits.length ? ` PHOTO-TEXT FAIL [${hits.join(', ')}]` : ''}`
      + `${designed.length ? ` photo-under-text by design: ${designed.length} boxes` : ''}`
      + `${small.length ? ` MIN-TEXT FAIL [${small.join('; ')}]` : ''}`);
  }
  return out.join('\n') + '\n' + photos.join('\n');
}

export async function both() {
  const i18n = await import(new URL('../js/i18n.js', import.meta.url).href);
  const start = i18n.getLang();
  i18n.setLang('en'); await document.fonts.ready; await sleep(400);
  let r = `EN ${innerWidth}x${innerHeight}\n${await audit()}`;
  i18n.setLang('zh'); await document.fonts.ready; await sleep(400);
  r += `\nZH\n${await audit()}`;
  i18n.setLang(start);
  return r;
}
