// flow-steps.js: the phone step strip (flow mode;
// references/deck-and-viz-contract.md in the project-page skill)
//
// In flow mode a viz module lists every step caption in ol.viz-steps under
// its figure. For a module with more than one step this turns that list into
// one horizontal swipe strip (one caption card per step, the next one
// peeking) with a row of controls under it, and lets the strip drive the
// figure: the card the strip settles on is the step the module shows.
//
//   const fs = createFlowSteps({ t, reducedMotion });
//   const ctl = fs.attach({ id, panel, steps, go(k, direction), onCard(k) });
//   ctl.goTo(k)   ctl.index   ctl.count   ctl.relabel()   ctl.reset()
//   window.__flowSteps.get(panelId) -> { index, step, count, goTo(k) }
//   window event 'flowsteps:change'  detail { panel, index, count }
//
// DOM it adds (all styling in css/base.css under html.is-flow):
//   ol.viz-steps.is-swipe[tabindex=0]      the module's list, now the strip
//     > li.viz-caption.is-current          the card the strip rests on
//   div.flow-steps                         controls row, right after the list
//     > div.flow-steps__dots
//         > button.flow-steps__dot[aria-current="step"]   one per step
//     > div.flow-steps__arrows
//         > button.flow-steps__arrow.flow-steps__arrow--prev[aria-disabled]
//         > button.flow-steps__arrow.flow-steps__arrow--next[aria-disabled]
//
// One code path: dots, arrows and keys only scroll the strip; the scroll
// position, once it settles, calls go(k). The list is the module's: when a
// module rebuilds it (setLang), the new list is taken over, the dots are
// rebuilt and the current card is restored without animation.

import { onLangChange } from './i18n.js';

const SETTLE_MS = 140;   // no scroll event for this long = settled (no scrollend)
const RAF_FALLBACK = 100; // rAF does not run in a hidden page: timer instead
const SMOOTH_GUARD = 900; // a smooth scroll that never moved: finish it at once

const registry = new Map();
if (typeof window !== 'undefined') {
  window.__flowSteps = {
    get(id) {
      const c = registry.get(String(id).replace(/^#/, ''));
      if (!c) return null;
      return { index: c.index, step: c.step, count: c.count, goTo: (k) => c.goTo(k) };
    },
    ids: () => [...registry.keys()],
  };
}

const CHEVRON = (d) => `<svg class="flow-steps__icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const ICON_PREV = CHEVRON('M10 3.5 5.5 8l4.5 4.5');
const ICON_NEXT = CHEVRON('M6 3.5 10.5 8 6 12.5');

const safe = (fn) => { try { return fn(); } catch (err) { console.debug('[flow-steps]', err); return undefined; } };

export function createFlowSteps({ t = (k) => k, reducedMotion = false } = {}) {
  const label = (key, vars = {}) => String(t(key)).replace(/\{(\w+)\}/g, (_, v) => (v in vars ? vars[v] : ''));

  function attach({ id, panel, steps, go, onCard }) {
    const mount = panel.querySelector('.viz[data-viz]:not(.viz--backdrop)') || panel;
    let strip = null;       // the current ol.viz-steps
    let cards = [];
    let controls = null;
    let dots = [];
    let prevBtn = null;
    let nextBtn = null;
    let index = 0;          // card the strip rests on (or is nearest to)
    let step = 0;           // last step sent to go()
    let pending = -1;       // card a dot / arrow / key asked for, until settled
    let rafId = 0;
    let rafTimer = 0;
    let settleTimer = 0;
    let guardTimer = 0;
    let guardExpired = false;
    let destroyed = false;

    const count = () => Math.max(1, Math.min(cards.length || steps, steps));
    const clampK = (k) => Math.max(0, Math.min(count() - 1, Math.round(k)));
    const left = (k) => (cards[k] ? cards[k].offsetLeft - cards[0].offsetLeft : 0);

    /* ---------------------------- controls ---------------------------- */
    function buildControls() {
      if (!controls) {
        controls = document.createElement('div');
        controls.className = 'flow-steps';
        const dotsBox = document.createElement('div');
        dotsBox.className = 'flow-steps__dots';
        const arrows = document.createElement('div');
        arrows.className = 'flow-steps__arrows';
        prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'flow-steps__arrow flow-steps__arrow--prev';
        prevBtn.innerHTML = ICON_PREV;
        nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'flow-steps__arrow flow-steps__arrow--next';
        nextBtn.innerHTML = ICON_NEXT;
        prevBtn.addEventListener('click', () => { if (prevBtn.getAttribute('aria-disabled') !== 'true') goTo(intent() - 1); });
        nextBtn.addEventListener('click', () => { if (nextBtn.getAttribute('aria-disabled') !== 'true') goTo(intent() + 1); });
        arrows.append(prevBtn, nextBtn);
        controls.append(dotsBox, arrows);
        controls.addEventListener('keydown', onKey);
      }
      const dotsBox = controls.firstElementChild;
      const n = count();
      if (dots.length !== n) {
        dotsBox.replaceChildren();
        dots = [];
        for (let k = 0; k < n; k++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'flow-steps__dot';
          b.addEventListener('click', () => goTo(k));
          dotsBox.append(b);
          dots.push(b);
        }
      }
      relabel();
      mark();
    }

    function relabel() {
      if (!controls) return;
      const n = count();
      dots.forEach((b, k) => b.setAttribute('aria-label', label('flow.step', { n: k + 1, count: n })));
      prevBtn.setAttribute('aria-label', label('flow.prev'));
      nextBtn.setAttribute('aria-label', label('flow.next'));
    }

    // Visual state only: current card, dots, arrows
    function mark() {
      cards.forEach((li, k) => li.classList.toggle('is-current', k === index));
      dots.forEach((b, k) => { if (k === index) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (prevBtn) prevBtn.setAttribute('aria-disabled', String(index <= 0));
      if (nextBtn) nextBtn.setAttribute('aria-disabled', String(index >= count() - 1));
    }

    /* ----------------------------- the strip ---------------------------- */
    // Takes over the module's current list. Returns true when it changed.
    function adopt() {
      const ol = mount.querySelector('ol.viz-steps') || panel.querySelector('ol.viz-steps');
      const lis = ol ? [...ol.children].filter((el) => el.tagName === 'LI') : [];
      const same = ol === strip && lis.length === cards.length && lis.every((li, k) => li === cards[k]);
      if (same && (!ol || ol.nextElementSibling === controls)) return false;
      if (strip && strip !== ol) unbindStrip(strip);
      if (!ol) { strip = null; cards = []; controls?.remove(); return true; }
      const fresh = ol !== strip;
      strip = ol;
      cards = lis;
      strip.classList.add('is-swipe');
      if (!strip.hasAttribute('tabindex')) strip.tabIndex = 0;
      if (fresh) bindStrip(strip);
      buildControls();
      if (strip.nextElementSibling !== controls) strip.after(controls);
      index = clampK(index);
      // A rebuilt list starts at its left edge: put the current card back,
      // without animation and without stepping the figure
      if (strip.scrollLeft !== left(index)) strip.scrollLeft = left(index);
      mark();
      return true;
    }

    function bindStrip(el) {
      el.addEventListener('scroll', onScroll, { passive: true });
      el.addEventListener('scrollend', settle);
      el.addEventListener('keydown', onKey);
      el.addEventListener('pointerdown', cancelPending, { passive: true });
      el.addEventListener('touchstart', cancelPending, { passive: true });
      el.addEventListener('wheel', cancelPending, { passive: true });
    }
    function unbindStrip(el) {
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('scrollend', settle);
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('pointerdown', cancelPending);
      el.removeEventListener('touchstart', cancelPending);
      el.removeEventListener('wheel', cancelPending);
      el.classList.remove('is-swipe');
    }

    function nearest() {
      if (!strip || !cards.length) return 0;
      const x = strip.scrollLeft;
      let best = 0;
      let bestD = Infinity;
      cards.forEach((_, k) => { const d = Math.abs(left(k) - x); if (d < bestD) { bestD = d; best = k; } });
      return clampK(best);
    }

    // rAF-throttled read of the scroll position (timer if rAF stalls)
    function onScroll() {
      if (!rafId) {
        rafId = requestAnimationFrame(read);
        clearTimeout(rafTimer);
        rafTimer = setTimeout(read, RAF_FALLBACK);
      }
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, SETTLE_MS);
    }
    function read() {
      cancelAnimationFrame(rafId);
      clearTimeout(rafTimer);
      rafId = 0;
      // While a dot / arrow / key scroll travels, the target stays marked
      if (!strip || pending >= 0) return;
      const k = nearest();
      if (k !== index) { index = k; mark(); onCard?.(k); emitChange(); }
    }

    // The strip came to rest: the figure follows the card it rests on
    function settle() {
      clearTimeout(settleTimer);
      if (!strip) return;
      if (pending >= 0) {
        // Still travelling towards the requested card (smooth scroll in flight)
        if (Math.abs(strip.scrollLeft - left(pending)) > 2 && !guardExpired) return;
        pending = -1;
        clearTimeout(guardTimer);
      }
      read();
      apply(index);
    }

    // A finger or wheel on the strip takes over from a requested scroll
    function cancelPending() {
      if (pending < 0) return;
      pending = -1;
      clearTimeout(guardTimer);
    }

    function apply(k) {
      if (k === step) return;
      const direction = k > step ? 1 : -1;
      step = k;
      safe(() => go(k, direction));
      emitChange();
    }

    const intent = () => (pending >= 0 ? pending : index);

    function goTo(k, { smooth = !reducedMotion } = {}) {
      if (!strip || !cards.length) return false;
      k = clampK(k);
      const x = left(k);
      if (Math.abs(strip.scrollLeft - x) < 1) {
        pending = -1;
        clearTimeout(guardTimer);
        index = k; mark(); apply(k);
        return true;
      }
      pending = k;
      guardExpired = false;
      // Mark the target at once so the dots answer the tap
      index = k; mark(); emitChange();
      strip.scrollTo({ left: x, behavior: smooth ? 'smooth' : 'auto' });
      // A smooth scroll that stalls (hidden page, interrupted) still lands
      clearTimeout(guardTimer);
      guardTimer = setTimeout(() => {
        guardExpired = true;
        if (pending === k && strip && Math.abs(strip.scrollLeft - x) > 2) strip.scrollTo({ left: x, behavior: 'auto' });
        settle();
      }, smooth ? SMOOTH_GUARD : 60);
      if (!smooth) settleSoon();
      return true;
    }
    const settleSoon = () => { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 0); };

    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      let k = null;
      if (e.key === 'ArrowRight') k = intent() + 1;
      else if (e.key === 'ArrowLeft') k = intent() - 1;
      else if (e.key === 'Home' && e.currentTarget === strip) k = 0;
      else if (e.key === 'End' && e.currentTarget === strip) k = count() - 1;
      if (k === null) return;
      e.preventDefault();
      goTo(k);
    }

    function emitChange() {
      window.dispatchEvent(new CustomEvent('flowsteps:change', { detail: { panel: id, index, step, count: count() } }));
    }

    /* --------------------------- watch the list -------------------------- */
    let queued = false;
    // Only mutations that can touch the list count: on the list itself, or
    // an element added / removed that is or holds a list (or the controls).
    // Text a module rewrites every frame (typing effects, counters) adds
    // text nodes only and is skipped without a query.
    const holdsList = (n) => n.nodeType === 1 && (n === controls || n.matches('ol.viz-steps') || !!n.querySelector('ol.viz-steps'));
    const relevant = (m) => m.target === strip
      || (m.target.nodeType === 1 && m.target.matches('ol.viz-steps'))
      || [...m.addedNodes].some(holdsList) || [...m.removedNodes].some(holdsList);
    const mo = 'MutationObserver' in window ? new MutationObserver((records) => {
      if (queued || destroyed || !records.some(relevant)) return;
      queued = true;
      queueMicrotask(() => { queued = false; safe(adopt); });
    }) : null;
    mo?.observe(mount, { childList: true, subtree: true });
    const offLang = onLangChange(() => { safe(adopt); relabel(); });
    // Card widths follow the strip: keep the current card in place on resize
    let ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(() => { if (strip && pending < 0 && Math.abs(strip.scrollLeft - left(index)) > 1) strip.scrollLeft = left(index); });
      ro.observe(mount);
    }

    safe(adopt);

    const ctl = {
      get index() { return index; },
      get step() { return step; },
      get count() { return count(); },
      goTo,
      relabel,
      // The panel re-entered at step 0 (deck.replay): strip back to the start
      reset() {
        pending = -1;
        index = 0; step = 0;
        if (strip) strip.scrollLeft = 0;
        mark(); emitChange();
      },
      destroy() {
        destroyed = true;
        mo?.disconnect(); ro?.disconnect(); offLang();
        if (strip) unbindStrip(strip);
        controls?.remove();
        registry.delete(id);
      },
    };
    registry.set(id, ctl);
    return ctl;
  }

  return { attach };
}
