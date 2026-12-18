// deck.js: the paged deck controller
// (references/deck-and-viz-contract.md in the project-page skill)
//
// One wheel flick, key press or swipe = one step. A panel with N steps
// consumes N gestures before the next panel; going back reverses. Inactive
// panels are inert and aria-hidden. The current panel and step are mirrored
// to the URL hash and to the panel element as data-step / data-step-last.
//
//   const deck = createDeck({ mode, reducedMotion, t });
//   deck.register(panelId, api)   api = { steps, enter, goToStep, leave } (viz instance or foundation panel)
//   deck.goTo(idOrIndex, step?)   deck.next()   deck.prev()
//   window event 'deck:change'    detail { panel, index, step, steps, direction }
//
// Deck mode: panels are stacked full screen layers; one gesture = one step.
// Flow mode: an ordinary scrolling document; enter() is called once per
// panel when it scrolls into view, at step 0, and goTo() scrolls. A panel
// with more than one step gets a swipe strip of its captions
// (js/flow-steps.js) that drives goToStep; next() / prev() move that strip.

import { createFlowSteps } from './flow-steps.js';

const PANEL_MS = 900;      // panel transition
const PANEL_MS_RM = 300;   // reduced motion crossfade
const STEP_MS = 650;       // minimum time between two steps
const STEP_MS_RM = 350;
const WHEEL_QUIET_MS = 220; // a pause this long ends a wheel gesture
const WHEEL_MIN = 4;       // ignore tiny deltas

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Tap guard for Observer's allowClicks. It removes exactly one event: the
// delayed, synthetic re-dispatch of a touch tap that already produced a
// native click. Observer re-dispatches a tap's click on release unless a
// native click arrived within 300 ms of real time; a native click whose
// handler runs longer (a language switch that re-renders every module can
// take half a second) then gets a second, synthetic click that toggles
// straight back. The guard is:
//   armed     by a trusted click that follows a touch press (never by a mouse
//             or keyboard activation), on that click's target
//   dropping  the next untrusted click on that target (or an ancestor or
//             descendant) that is not dispatched inside the trusted click's
//             own dispatch (a handler calling child.click() passes), once
//   disarmed  by the next press of any kind, by any key, and after one drop
// No time window: a later tap is a new press and disarms it.
// [guard:start]
function createTapGuard() {
  let touchPressed = false; // the last press was a touch, not yet followed by a click
  let armedOn = null;       // target of the trusted click of that touch press
  let trusted = null;       // the last trusted click event; eventPhase 0 once its dispatch is over
  const near = (a, b) => a === b || !!(a && a.contains && a.contains(b)) || !!(b && b.contains && b.contains(a));
  return {
    press(pointerType) { touchPressed = pointerType === 'touch'; armedOn = null; },
    key() { touchPressed = false; armedOn = null; },
    // Capture phase on window. Returns true when the click must be dropped.
    clickStart(e) {
      if (e.isTrusted) {
        armedOn = touchPressed ? e.target : null;
        touchPressed = false;
        trusted = e;
        return false;
      }
      const nested = !!(trusted && trusted.eventPhase !== 0); // dispatched from inside its handler
      if (nested || !armedOn || !near(armedOn, e.target)) return false;
      armedOn = null;
      return true;
    },
  };
}
// [guard:end]
const safe = (fn, label) => { try { return fn(); } catch (err) { console.debug(`[deck] ${label} threw`, err); return undefined; } };

export function decideMode() {
  const forced = new URLSearchParams(location.search).get('mode');
  if (forced === 'deck' || forced === 'flow') return { mode: forced, forced: true };
  return { mode: window.innerWidth >= 768 && window.innerHeight >= 560 ? 'deck' : 'flow', forced: false };
}

export function createDeck({
  root = document,
  mode = 'deck',
  forcedMode = false,
  reducedMotion = false,
  t = (k) => k,
  syncHash = true,
  rail = root.querySelector ? root.querySelector('[data-rail]') : null,
} = {}) {
  const gsap = window.gsap;
  const html = document.documentElement;
  const panels = [...root.querySelectorAll('[data-panel]')].map((el, index) => ({
    el,
    id: el.id,
    index,
    steps: 1,
    api: null,
    entered: false,
    visible: false,
    flow: null, // flow mode swipe strip controller (js/flow-steps.js)
    nameKey: el.dataset.nameKey,
  }));

  let index = 0;
  let step = 0;
  let busyUntil = 0;
  let paused = false;
  let started = false;

  const isBusy = () => performance.now() < busyUntil;
  const lock = (ms) => { busyUntil = performance.now() + ms; };
  const panelMs = () => (reducedMotion ? PANEL_MS_RM : PANEL_MS);
  const stepMs = () => (reducedMotion ? STEP_MS_RM : STEP_MS);

  function indexOf(target) {
    if (typeof target === 'number') return clamp(Math.round(target), 0, panels.length - 1);
    if (!target) return -1;
    let el = typeof target === 'string' ? document.getElementById(target.replace(/^#/, '')) : target;
    if (!el) return -1;
    const panelEl = el.closest('[data-panel]');
    return panels.findIndex((p) => p.el === panelEl);
  }

  // Expose the step to CSS on the panel element: data-step="<i>" and
  // data-step-last (present on the final step, and on one step panels)
  function markStep(p, s) {
    p.el.dataset.step = String(s);
    p.el.toggleAttribute('data-step-last', s >= p.steps - 1);
  }

  function emit(direction) {
    const p = panels[index];
    markStep(p, step);
    window.dispatchEvent(new CustomEvent('deck:change', {
      detail: { panel: p.id, index, step, steps: p.steps, direction },
    }));
    updateRail();
    if (syncHash && started) {
      const url = new URL(location.href);
      url.hash = index === 0 ? '' : `#${p.id}`;
      history.replaceState(history.state, '', url.hash ? url : url.pathname + url.search);
    }
  }

  /* ------------------------------ rail ------------------------------ */
  let ticks = [];
  function buildRail() {
    if (!rail || mode !== 'deck') return;
    const list = rail.querySelector('[data-rail-list]');
    list.replaceChildren();
    ticks = panels.map((p) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rail__tick';
      const label = document.createElement('span');
      label.className = 'rail__label caption-4 mono';
      b.append(label);
      b.addEventListener('click', () => goTo(p.index, 0, { source: 'rail' }));
      li.append(b);
      list.append(li);
      return { b, label };
    });
    rail.hidden = false;
    refreshLabels();
  }
  function refreshLabels() {
    panels.forEach((p) => p.flow && p.flow.relabel());
    ticks.forEach(({ b, label }, i) => {
      const name = t(panels[i].nameKey);
      label.textContent = name;
      b.setAttribute('aria-label', `${t('rail.goTo')} ${name}`);
    });
    updateRail();
  }
  function updateRail() {
    if (!rail || mode !== 'deck') return;
    ticks.forEach(({ b }, i) => {
      if (i === index) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-past', i < index);
    });
    const p = panels[index];
    const nameEl = rail.querySelector('[data-rail-name]');
    const stepEl = rail.querySelector('[data-rail-step]');
    if (nameEl) nameEl.textContent = t(p.nameKey);
    if (stepEl) stepEl.textContent = p.steps > 1 ? `${step + 1} / ${p.steps}` : '';
  }

  /* --------------------------- panel states -------------------------- */
  function setActiveAttrs(activeIdx) {
    panels.forEach((p, i) => {
      const on = i === activeIdx;
      p.el.classList.toggle('is-active', on);
      if (mode === 'deck') {
        if (on) { p.el.removeAttribute('inert'); p.el.removeAttribute('aria-hidden'); }
        else { p.el.setAttribute('inert', ''); p.el.setAttribute('aria-hidden', 'true'); }
      }
    });
  }

  // Settled state: no tween involved, nothing left mid fade
  function settleItems(p) {
    const items = p.el.querySelectorAll('[data-enter]');
    if (!items.length || !gsap) return;
    gsap.killTweensOf(items);
    gsap.set(items, { opacity: 1, clearProps: 'opacity,transform' });
  }

  function enterItems(p, delay = 0.18) {
    if (!gsap) return;
    const items = p.el.querySelectorAll('[data-enter]');
    if (!items.length) return;
    gsap.killTweensOf(items);
    if (reducedMotion) {
      // opacity, not autoAlpha: items stay focusable while they fade in
      gsap.fromTo(items, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none', overwrite: true });
    } else {
      gsap.fromTo(items, { opacity: 0, y: 32 }, {
        opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.07, delay, overwrite: true,
        clearProps: 'transform',
      });
    }
  }

  function callEnter(p, direction, s, immediate) {
    p.entered = true;
    if (p.api && typeof p.api.enter === 'function') safe(() => p.api.enter({ direction, step: s, immediate }), `${p.id}.enter`);
  }
  function callLeave(p, direction) {
    if (p.api && typeof p.api.leave === 'function') safe(() => p.api.leave({ direction }), `${p.id}.leave`);
  }

  function focusTitle(p) {
    const title = p.el.querySelector('[data-panel-title]');
    if (!title) return;
    if (!title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  }

  /* ------------------------------ moves ------------------------------ */
  function stepTo(s, direction, { immediate = false, source } = {}) {
    const p = panels[index];
    s = clamp(s, 0, p.steps - 1);
    if (s === step) return false;
    step = s;
    lock(immediate ? 0 : stepMs());
    if (p.api && typeof p.api.goToStep === 'function') safe(() => p.api.goToStep(s, { direction, immediate }), `${p.id}.goToStep`);
    emit(direction);
    if (source === 'key') focusTitle(p);
    return true;
  }

  // Only the inline properties the panel transition sets. Never 'all': that
  // also deletes custom properties other code stores on the panel (the
  // hero's measured --hero-h1-bottom, for one).
  const PANEL_PROPS = 'opacity,visibility,transform';

  function panelTo(i, s, direction, { source, immediate = false } = {}) {
    const from = panels[index];
    const to = panels[i];
    s = clamp(s, 0, to.steps - 1);
    if (i === index) return stepTo(s, direction, { source, immediate });

    lock(immediate ? 0 : panelMs());
    callLeave(from, direction);
    index = i;
    step = s;
    setActiveAttrs(i);

    // Keyboard, nav and rail moves send focus to the new title, once the
    // panel is visible (a visibility: hidden element cannot take focus).
    const wantFocus = source === 'key' || source === 'nav' || source === 'rail';
    let focused = !wantFocus;
    const focusOnce = () => {
      if (focused || getComputedStyle(to.el).visibility === 'hidden') return;
      focused = true;
      focusTitle(to);
    };

    if (gsap && !immediate) {
      gsap.killTweensOf([from.el, to.el]);
      if (reducedMotion) {
        gsap.to(from.el, { autoAlpha: 0, duration: 0.3, ease: 'none', onComplete: () => gsap.set(from.el, { clearProps: PANEL_PROPS }) });
        gsap.fromTo(to.el, { autoAlpha: 0, y: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'none', clearProps: 'transform', onUpdate: focusOnce, onComplete: focusOnce });
      } else {
        gsap.to(from.el, {
          autoAlpha: 0, y: -48 * direction, duration: 0.75, ease: 'power2.inOut',
          onComplete: () => gsap.set(from.el, { clearProps: PANEL_PROPS }),
        });
        gsap.fromTo(to.el, { autoAlpha: 0, y: 72 * direction }, {
          autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', delay: 0.12, clearProps: 'transform',
          onUpdate: focusOnce, onComplete: focusOnce,
        });
      }
      enterItems(to, reducedMotion ? 0 : 0.28);
    } else if (gsap) {
      gsap.killTweensOf([from.el, to.el]);
      gsap.set(from.el, { clearProps: PANEL_PROPS });
      gsap.set(to.el, { autoAlpha: 1, clearProps: 'transform' });
      settleItems(from);
      settleItems(to);
    }
    callEnter(to, direction, s, immediate);
    emit(direction);
    if (immediate || !gsap) focusOnce();
    else if (wantFocus) setTimeout(() => { if (!focused && index === to.index) { gsap.set(to.el, { autoAlpha: 1 }); focusOnce(); } }, reducedMotion ? 400 : 1100); // safety net if a tween is interrupted
    return true;
  }

  // Flow mode: next / prev move the current panel's strip, if it has one
  function flowMove(delta) {
    const f = panels[index] && panels[index].flow;
    if (!f) return false;
    const k = f.index + delta;
    return k >= 0 && k < f.count ? f.goTo(k) : false;
  }

  function next(source = 'api') {
    if (mode === 'flow') return flowMove(1);
    if (paused || isBusy()) return false;
    const p = panels[index];
    if (step < p.steps - 1) return stepTo(step + 1, 1, { source });
    if (index < panels.length - 1) return panelTo(index + 1, 0, 1, { source });
    return false;
  }

  function prev(source = 'api') {
    if (mode === 'flow') return flowMove(-1);
    if (paused || isBusy()) return false;
    if (step > 0) return stepTo(step - 1, -1, { source });
    if (index > 0) return panelTo(index - 1, panels[index - 1].steps - 1, -1, { source });
    return false;
  }

  function goTo(target, s = 0, opts = {}) {
    // Accept goTo(id, {immediate}) as well as goTo(id, step, {immediate})
    if (s && typeof s === 'object') { opts = s; s = 0; }
    const { source = 'api', immediate = false } = opts;
    s = Number.isFinite(+s) ? Math.max(0, Math.floor(+s)) : 0;
    const i = indexOf(target);
    if (i < 0) return false;
    if (mode === 'flow') {
      const el = panels[i].el;
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      if (source !== 'api') focusTitle(panels[i]);
      return true;
    }
    if (paused) return false;
    const direction = i === index ? Math.sign(s - step) || 1 : Math.sign(i - index);
    return panelTo(i, s, direction, { source, immediate });
  }

  /* ------------------------------ input ------------------------------ */
  let wheelObs = null;
  let touchObs = null;
  const tapGuard = createTapGuard();
  function bindTapGuard() {
    window.addEventListener('pointerdown', (e) => tapGuard.press(e.pointerType), true);
    window.addEventListener('touchstart', () => tapGuard.press('touch'), { capture: true, passive: true });
    window.addEventListener('keydown', () => tapGuard.key(), true);
    window.addEventListener('click', (e) => {
      if (tapGuard.clickStart(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }
  function bindInput() {
    const Observer = window.Observer;
    let lastWheelT = 0;
    let lastMag = 0;
    let inGesture = false;

    const onWheel = (deltaY) => {
      const now = performance.now();
      const gap = now - lastWheelT;
      lastWheelT = now;
      const mag = Math.abs(deltaY);
      if (gap > WHEEL_QUIET_MS) inGesture = false;
      if (paused) return;
      if (isBusy()) { if (inGesture) lastMag = mag; return; }
      // still the same gesture (trackpad inertia) unless a clear new push
      if (inGesture && !(mag > lastMag * 1.6 && mag > 40)) { lastMag = mag; return; }
      lastMag = mag;
      if (mag < WHEEL_MIN) return;
      inGesture = true;
      if (deltaY > 0) next('wheel'); else prev('wheel');
    };

    if (Observer) {
      wheelObs = Observer.create({
        target: window,
        type: 'wheel',
        wheelSpeed: 1,
        preventDefault: true,
        onWheel: (self) => onWheel(self.deltaY),
      });
      let swiped = false;
      touchObs = Observer.create({
        target: window,
        type: 'touch',
        tolerance: 24,
        preventDefault: true,
        // preventDefault on touchmove can swallow the click of a tap with a
        // little finger movement; Observer then re-dispatches it on release
        // when no native click arrived within 300 ms of real time. A native
        // click whose handler runs longer would get a second, synthetic
        // click: the tap guard (createTapGuard above) drops that one event.
        allowClicks: true,
        onPress: () => { swiped = false; },
        onUp: () => { if (!swiped) { swiped = true; next('touch'); } },   // finger moved up: forward
        onDown: () => { if (!swiped) { swiped = true; prev('touch'); } }, // finger moved down: back
      });
      bindTapGuard();
    } else {
      window.addEventListener('wheel', (e) => { e.preventDefault(); onWheel(e.deltaY); }, { passive: false });
    }

    document.addEventListener('keydown', (e) => {
      if (paused || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
      const onControl = /^(BUTTON|A|SUMMARY)$/.test(tag);
      let handled = true;
      switch (e.key) {
        case 'ArrowDown': case 'PageDown': next('key'); break;
        case 'ArrowUp': case 'PageUp': prev('key'); break;
        case ' ':
          if (onControl) { handled = false; break; }
          if (e.shiftKey) prev('key'); else next('key');
          break;
        case 'Home': if (!isBusy()) goTo(0, 0, { source: 'key' }); break;
        case 'End': if (!isBusy()) goTo(panels.length - 1, panels[panels.length - 1].steps - 1, { source: 'key' }); break;
        default: handled = false;
      }
      if (handled) e.preventDefault();
    });

    window.addEventListener('hashchange', () => {
      const i = indexOf(location.hash);
      if (i >= 0 && i !== index) goTo(i, 0, { source: 'nav' });
    });
  }

  /* --------------------------- flow mode ---------------------------- */
  // Flow mode enters each panel once, at step 0 (or at the card the reader
  // already swiped to), the first time it scrolls into view. A panel with
  // more than one step gets the swipe strip (js/flow-steps.js): the strip
  // then drives goToStep. leave() is not called in flow mode.
  let flowSteps = null;
  const flowStep = (p) => (p.flow ? p.flow.step : 0);
  function flowEnter(p, immediate) {
    if (p.entered || !p.api) return;
    const s = flowStep(p);
    markStep(p, s);
    callEnter(p, 1, s, immediate);
  }
  // Strip settled on card k: step the figure (before entry, only remember it)
  function flowGo(p, k, direction) {
    markStep(p, k);
    if (p.index === index) step = k;
    if (!p.entered) return;
    if (p.api && typeof p.api.goToStep === 'function') {
      safe(() => p.api.goToStep(k, { direction, animate: true, immediate: false }), `${p.id}.goToStep`);
    }
  }
  function attachFlowSteps(p) {
    if (p.flow) { p.flow.destroy(); p.flow = null; }
    if (p.steps < 2) return;
    flowSteps = flowSteps || createFlowSteps({ t, reducedMotion });
    p.flow = safe(() => flowSteps.attach({
      id: p.id,
      panel: p.el,
      steps: p.steps,
      go: (k, direction) => flowGo(p, k, direction),
    }), `${p.id}.flowSteps`) || null;
  }

  function bindFlow() {
    if (!('IntersectionObserver' in window)) {
      panels.forEach((p) => { p.visible = true; flowEnter(p, true); });
      return;
    }
    const enterIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const p = panels.find((x) => x.el === entry.target);
        p.visible = entry.isIntersecting;
        if (entry.isIntersecting) flowEnter(p, false);
      });
    }, { threshold: 0.2 });
    const currentIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const i = panels.findIndex((x) => x.el === entry.target);
        if (i !== index) { index = i; step = flowStep(panels[i]); emit(1); }
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    panels.forEach((p) => { enterIO.observe(p.el); currentIO.observe(p.el); });
  }

  /* ---------------------------- public ------------------------------ */
  function register(target, api) {
    const i = indexOf(target);
    if (i < 0 || !api) return;
    const p = panels[i];
    p.api = api;
    const n = Number(api.steps);
    p.steps = Number.isInteger(n) && n >= 1 ? n : 1;
    if (mode === 'flow') {
      attachFlowSteps(p);
      markStep(p, flowStep(p));
      if (p.visible) flowEnter(p, false);
      return;
    }
    if (i === index && started) {
      step = clamp(step, 0, p.steps - 1);
      callEnter(p, 1, step, step !== 0 || p.deepLinked === true);
      markStep(p, step);
      updateRail();
    } else {
      markStep(p, 0);
    }
  }

  // Coming back to a hidden or occluded tab: settle any in flight panel
  // transition and entrance stagger to its end state
  function settleTransitions() {
    if (!gsap || mode !== 'deck') return;
    panels.forEach((p) => {
      gsap.getTweensOf(p.el).forEach((tw) => tw.progress(1));
      gsap.getTweensOf(p.el.querySelectorAll('[data-enter]')).forEach((tw) => tw.progress(1));
    });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') settleTransitions(); });

  function start() {
    if (mode === 'deck') {
      html.classList.add('is-deck');
      html.classList.remove('is-flow');
      buildRail();
      const fromHash = indexOf(location.hash);
      index = fromHash >= 0 ? fromHash : 0;
      step = 0;
      setActiveAttrs(index);
      if (gsap) panels.forEach((p, i) => gsap.set(p.el, { autoAlpha: i === index ? 1 : 0 }));
      panels.forEach((p) => markStep(p, 0));
      bindInput();
      started = true;
      // A hash deep link lands settled: no entrance tween to depend on
      const deep = index > 0;
      panels[index].deepLinked = deep;
      if (deep) settleItems(panels[index]); else enterItems(panels[index], 0.1);
      callEnter(panels[index], 1, 0, deep);
      emit(1);
    } else {
      html.classList.add('is-flow');
      html.classList.remove('is-deck');
      if (rail) rail.hidden = true;
      bindFlow();
      started = true;
    }
    // Leaving or entering deck mode needs a fresh layout: reload once the size settles
    if (!forcedMode) {
      let timer = 0;
      window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (decideMode().mode !== mode) location.reload(); }, 400);
      });
    }
  }

  const deck = {
    mode,
    panels,
    get index() { return index; },
    get step() { return step; },
    get panel() { return panels[index]; },
    next: () => next('api'),
    prev: () => prev('api'),
    goTo,
    register,
    indexOf,
    refreshLabels,
    settleTransitions,
    tapGuard, // exposed for scripted checks (dev): press(), key(), clickStart(e)
    pause() { paused = true; wheelObs?.disable(); touchObs?.disable(); },
    resume() { paused = false; wheelObs?.enable(); touchObs?.enable(); },
    start,
    replay() {
      const p = panels[index];
      callLeave(p, 1);
      step = 0;
      if (p.flow) p.flow.reset();
      enterItems(p, 0.1);
      callEnter(p, 1, 0, false);
      emit(1);
    },
  };
  return deck;
}
