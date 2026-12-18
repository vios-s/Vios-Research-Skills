// js/viz/example-steps.js
// A small, complete example of the viz module contract
// (references/deck-and-viz-contract.md). Copy it to start a new module.
//
// What it explains (every module must be able to answer this): a state
// change should read at a glance. A trace is green while healthy, turns red
// at the instant of failure, is flagged for review, and a corrected path
// continues in its own colour. Three reader advanced steps.
//
// What it demonstrates
//   1. render(step): every step is a complete state, reachable from any
//      other step (forwards, backwards, by a jump).
//   2. One progress value drives one object: the trace's drawn length and
//      the dot at its head are both computed from `st.p` inside apply(), so
//      the dot can never run ahead of the line.
//   3. Reduced motion: no travel, the settled state appears with a short
//      opacity crossfade, no idle loop.
//   4. Flow mode (phones): the same render(step), from step 0; the figure
//      keeps one height at every step, inside the phone figure box
//      max(300px, min(460px, 56svh)) (css/viz/example-steps.css), and every
//      caption is listed once in ol.viz-steps, the mount's last child. The shell
//      (js/flow-steps.js) turns that list into a swipe strip whose cards
//      call goToStep; the module only builds the list (again on setLang,
//      never on render) and does not style it.
//   5. SVG labels that never render below 13px, whatever the mount size.

const STRINGS = {
  en: {
    tag: 'Illustration',
    summary: 'Illustration: a signal is green while healthy, turns red at the instant it fails, is flagged for review, and a corrected path continues in teal.',
    normal: 'Normal',
    failure: 'Failure',
    flagged: 'Flagged for review',
    fixed: 'Corrected',
    axis: 'time',
    steps: [
      { title: 'Show the normal state first', text: 'One trace, in the colour that means healthy. Nothing else competes for attention.' },
      { title: 'Mark the failure where it happens', text: 'The trace turns red at the instant of failure, so the change reads at a glance.' },
      { title: 'Flag it, then show the fix', text: 'A flag marks what needs review. The corrected path continues in its own colour.' },
    ],
  },
  zh: {
    tag: '示意',
    summary: '示意图：信号正常时为绿色，在失败的那一刻变红，随后被标记待复核，更正后的路径以青色继续。',
    normal: '正常',
    failure: '失败',
    flagged: '待复核',
    fixed: '已更正',
    axis: '时间',
    steps: [
      { title: '先展示正常状态', text: '只有一条曲线，用代表正常的颜色，画面里没有别的东西。' },
      { title: '在出错的位置标出失败', text: '曲线在失败的那一刻变红，变化一眼可见。' },
      { title: '先标记，再展示更正', text: '标记指出需要复核的地方，更正后的路径用自己的颜色继续。' },
    ],
  },
};
const STEPS = 3;

// Geometry, in viewBox units. The failing trace shares its first segment
// with HEALTHY, so the failure point is exactly where HEALTHY ends.
const VB = { w: 640, h: 360 };
const HEALTHY = 'M40 210 C 90 170, 130 170, 170 200 S 250 235, 290 200 S 340 165, 360 190';
const TRACE = `${HEALTHY} L 378 236 L 394 222 L 412 270 L 430 258 L 452 296`;
const FIX = 'M360 190 C 400 160, 440 160, 480 190 S 560 215, 600 185';
const FAIL_AT = { x: 360, y: 190 };
const MIN_LABEL_PX = 13; // rendered size floor for text inside the SVG

const svgEl = (tag, attrs = {}) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
};

export default {
  init(root, ctx) {
    const gsap = ctx.gsap;
    const flow = ctx.mode === 'flow';
    const rm = ctx.reducedMotion;
    let lang = ctx.lang;
    let step = 0;
    let tl = null;
    let idle = null;

    /* ------------------------------ DOM ------------------------------ */
    // Deck: tag, stage, one live caption. Flow: a fixed height figure
    // (tag and stage), then the list of every caption as the last child.
    root.setAttribute('role', 'group');
    root.innerHTML = flow
      ? `<div class="ex__fig">
          <div class="ex__top"><span class="tag tag--illustration" data-tag></span></div>
          <div class="ex__stage"></div>
        </div>`
      : `<div class="ex__top"><span class="tag tag--illustration" data-tag></span></div>
        <div class="ex__stage"></div>
        <div class="ex__text"></div>`;
    const stage = root.querySelector('.ex__stage');
    const textBox = root.querySelector('.ex__text');

    const svg = svgEl('svg', { viewBox: `0 0 ${VB.w} ${VB.h}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' });
    const scene = svgEl('g');
    svg.append(scene);
    [130, 210, 290].forEach((y) => scene.append(svgEl('line', { class: 'ex__grid', x1: 40, x2: 600, y1: y, y2: y })));
    scene.append(svgEl('line', { class: 'ex__axis', x1: 40, x2: 600, y1: 320, y2: 320 }));
    const axisLabel = svgEl('text', { class: 'ex__label', x: 600, y: 346, 'text-anchor': 'end' });

    // Measuring paths (never shown)
    const healthyRef = svgEl('path', { d: HEALTHY, fill: 'none', stroke: 'none' });
    // Two copies of the same trace: green up to the failure point, red after
    const okTrace = svgEl('path', { class: 'ex__trace ex__trace--ok', d: TRACE });
    const badTrace = svgEl('path', { class: 'ex__trace ex__trace--danger', d: TRACE });
    const fixTrace = svgEl('path', { class: 'ex__trace ex__trace--fix', d: FIX });
    const failTick = svgEl('line', { class: 'ex__tick', x1: FAIL_AT.x, x2: FAIL_AT.x, y1: FAIL_AT.y + 10, y2: 320 });
    const flagRing = svgEl('circle', { class: 'ex__flag', cx: FAIL_AT.x, cy: FAIL_AT.y, r: 22 });
    const halo = svgEl('circle', { class: 'ex__halo', r: 12 });
    const dot = svgEl('circle', { class: 'ex__dot', r: 5.5 });
    const fixDot = svgEl('circle', { class: 'ex__dot ex__dot--fix', r: 5.5 });
    const normalLabel = svgEl('text', { class: 'ex__label ex__label--ok', x: 48, y: 150 });
    const failLabel = svgEl('text', { class: 'ex__label ex__label--danger', x: FAIL_AT.x - 30, y: 300, 'text-anchor': 'end' });
    const flagLabel = svgEl('text', { class: 'ex__label ex__label--flag', x: FAIL_AT.x, y: FAIL_AT.y - 38, 'text-anchor': 'middle' });
    // Below the end of the fix, so it never meets the flag label on narrow mounts
    const fixLabel = svgEl('text', { class: 'ex__label ex__label--fix', x: 600, y: 252, 'text-anchor': 'end' });
    scene.append(healthyRef, failTick, okTrace, badTrace, fixTrace, flagRing, halo, dot, fixDot,
      normalLabel, failLabel, flagLabel, fixLabel, axisLabel);
    stage.append(svg);

    const L = okTrace.getTotalLength();
    const FAIL = healthyRef.getTotalLength();
    const FL = fixTrace.getTotalLength();

    /* --------------------- one progress value, one object ---------------- */
    // st.p: drawn length of the trace (0..L). st.q: drawn fraction of the fix.
    const st = { p: 0, q: 0 };
    const apply = () => {
      const p = Math.max(0, Math.min(L, st.p));
      okTrace.setAttribute('stroke-dasharray', `${Math.min(p, FAIL)} ${L * 2}`);
      badTrace.setAttribute('stroke-dasharray', `0 ${FAIL} ${Math.max(0, p - FAIL)} ${L * 2}`);
      const head = okTrace.getPointAtLength(p);
      const failed = p > FAIL + 0.5;
      [dot, halo].forEach((c) => { c.setAttribute('cx', head.x); c.setAttribute('cy', head.y); });
      dot.style.fill = failed ? 'var(--danger)' : 'var(--ok)';
      halo.style.stroke = failed ? 'var(--danger)' : 'var(--ok)';
      const q = Math.max(0, Math.min(1, st.q));
      fixTrace.setAttribute('stroke-dasharray', `${q * FL} ${FL * 2}`);
      const fh = fixTrace.getPointAtLength(q * FL);
      fixDot.setAttribute('cx', fh.x);
      fixDot.setAttribute('cy', fh.y);
      fixDot.style.opacity = q > 0.001 ? 1 : 0;
    };

    // The complete state of each step: progress targets and element opacity
    const TARGET = [{ p: FAIL, q: 0 }, { p: L, q: 0 }, { p: L, q: 1 }];
    const OPACITY = (i) => new Map([
      [normalLabel, 1],
      [failTick, i >= 1 ? 1 : 0],
      [failLabel, i >= 1 ? 1 : 0],
      [badTrace, 1], // never faded: a state colour keeps 3:1 as a graphic
      [flagRing, i >= 2 ? 1 : 0],
      [flagLabel, i >= 2 ? 1 : 0],
      [fixLabel, i >= 2 ? 1 : 0],
    ]);

    /* ------------------------------ text ------------------------------ */
    // Flow mode: every caption, in order, as the mount's last child. Built
    // on init and on setLang only: render() never touches it, so a swipe in
    // progress is never interrupted by a rebuilt list.
    const writeList = () => {
      const s = STRINGS[lang] || STRINGS.en;
      const ol = document.createElement('ol');
      ol.className = 'viz-steps';
      s.steps.forEach((c, k) => {
        const li = document.createElement('li');
        li.className = 'viz-caption';
        li.innerHTML = '<span class="viz-caption__step"></span><span class="viz-caption__title"></span><span class="viz-caption__text"></span>';
        li.children[0].textContent = `${k + 1} / ${STEPS}`;
        li.children[1].textContent = c.title;
        li.children[2].textContent = c.text;
        ol.append(li);
      });
      const old = root.querySelector(':scope > ol.viz-steps');
      if (old) old.replaceWith(ol); else root.append(ol);
    };

    const writeText = () => {
      const s = STRINGS[lang] || STRINGS.en;
      root.setAttribute('aria-label', s.summary);
      root.querySelector('[data-tag]').textContent = s.tag;
      normalLabel.textContent = s.normal;
      failLabel.textContent = s.failure;
      flagLabel.textContent = s.flagged;
      fixLabel.textContent = s.fixed;
      axisLabel.textContent = `${s.axis} →`;
      if (flow) return;
      textBox.innerHTML = '<div class="viz-caption" aria-live="polite"><span class="viz-caption__step"></span><span class="viz-caption__title"></span><span class="viz-caption__text"></span></div>';
      const cap = textBox.firstElementChild;
      cap.children[0].textContent = `${step + 1} / ${STEPS}`;
      cap.children[1].textContent = s.steps[step].title;
      cap.children[2].textContent = s.steps[step].text;
    };

    // Keep labels legible: font size in viewBox units = floor / scale
    const fit = () => {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const scale = Math.min(r.width / VB.w, r.height / VB.h);
      const size = Math.max(12, Math.min(30, MIN_LABEL_PX / scale));
      svg.style.setProperty('--ex-label', `${size}px`);
    };
    const ro = 'ResizeObserver' in window ? new ResizeObserver(fit) : null;
    ro?.observe(svg);

    /* ----------------------------- render ----------------------------- */
    const render = (i, { animate = false } = {}) => {
      step = i;
      writeText();
      tl?.kill();
      tl = null;
      const target = TARGET[i];
      const vis = OPACITY(i);
      // Everything a killed tween may have left halfway is set again here,
      // the scene's own opacity included (the reduced-motion crossfade
      // animates it), so render(i) is complete from any state
      if (gsap) gsap.set(scene, { opacity: 1 }); else scene.style.opacity = 1;
      // Superseded once the fix exists: a thinner stroke at full colour
      badTrace.classList.toggle('is-superseded', i >= 2);
      if (!gsap || !animate) {
        Object.assign(st, target);
        apply();
        vis.forEach((o, el) => { if (gsap) gsap.set(el, { opacity: o }); else el.style.opacity = o; });
        return;
      }
      if (rm) {
        // Reduced motion: settled state at once, opacity crossfade only
        Object.assign(st, target);
        apply();
        vis.forEach((o, el) => gsap.set(el, { opacity: o }));
        tl = gsap.fromTo(scene, { opacity: 0.2 }, { opacity: 1, duration: 0.35, ease: 'none' });
        return;
      }
      tl = gsap.timeline();
      tl.to(st, { ...target, duration: 1.0, ease: 'power3.out', onUpdate: apply }, 0);
      vis.forEach((o, el) => {
        const showing = o > Number(gsap.getProperty(el, 'opacity'));
        tl.to(el, { opacity: o, duration: 0.5, ease: 'power2.out' }, showing ? 0.45 : 0);
      });
    };

    const startIdle = () => {
      if (!gsap || rm || flow) return;
      idle = gsap.fromTo(halo, { opacity: 0 }, { opacity: 0.5, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.1 });
    };
    const stopIdle = () => { idle?.kill(); idle = null; if (gsap) gsap.set(halo, { opacity: 0 }); };

    if (flow) writeList();
    render(step);
    fit();

    return {
      steps: STEPS,
      enter({ direction, step: s, immediate }) {
        stopIdle();
        // Arriving from above at step 0 (deck, or flow scrolling into view):
        // draw from nothing. Arriving from below or by a jump: show the
        // requested state at once.
        const fromStart = !immediate && direction > 0 && gsap && !rm && s === 0;
        if (fromStart) {
          Object.assign(st, { p: 0, q: 0 });
          apply();
          render(s, { animate: true });
        } else {
          render(s);
        }
        fit();
        startIdle();
      },
      goToStep(i, { immediate }) {
        stopIdle();
        render(i, { animate: !immediate && Math.abs(i - step) === 1 });
        startIdle();
      },
      leave() {
        stopIdle();
        tl?.progress(1);
      },
      setLang(next) {
        lang = next;
        writeText();
        if (flow) writeList();
        fit();
      },
      destroy() {
        stopIdle();
        tl?.kill();
        ro?.disconnect();
        root.replaceChildren();
      },
    };
  },
};
