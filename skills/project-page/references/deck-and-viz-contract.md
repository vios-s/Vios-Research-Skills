# Deck and viz module contract

The scaffold implements all of this in `templates/js/deck.js`, `templates/js/flow-steps.js`, `templates/js/main.js` and `templates/dev/harness.html`. Read this file before writing a diagram module or changing the deck.

## Interaction model: a paged deck

- The page is a vertical deck of full-viewport **panels** (`100dvh`). On desktop there is no free scrolling.
- **One gesture = one step.** One wheel flick, `ArrowDown`, `PageDown`, `Space` or upward swipe advances one step. A panel may have several steps; after its last step the next gesture turns to the next panel. Going back reverses: previous step, then the previous panel, arriving on its last step. `Home` and `End` jump to the ends.
- **Trackpad inertia never skips two steps.** The controller groups wheel events into gestures (a 220ms pause ends a gesture; a clearly stronger new push starts a new one) and holds a lock while a step (650ms) or panel transition (900ms) plays.
- **Panel transition** is owned by the deck: the outgoing panel lifts and fades, the incoming one rises into place (about 0.9s on the project curve). Under reduced motion: a 300ms crossfade.
- **Entry stagger**: elements marked `data-enter` rise 32px and fade in, 70ms apart, when their panel becomes active.
- **Inactive panels are `inert` and `aria-hidden`**; keyboard, nav and rail moves send focus to the new panel's `[data-panel-title]`.
- **Hash deep links**: `#<panel id>` opens that panel settled (no entrance tween to depend on); the hash follows the reader through `history.replaceState`.
- **Progress rail** on the right edge: one tick per panel, hover label with the panel name, click to jump; bottom right shows the current panel name and `2 / 6` for multi-step panels.
- **`data-step` and `data-step-last`** are set on the active panel element, so CSS can react to steps. The scaffold's `[data-show-on-last]` reveals principle chips on the last step of a diagram.
- **Flow mode** below 768px wide or 560px tall: an ordinary scrolling document, panels at natural height, each diagram stepped by a swipe strip of its captions (next section). A resize that crosses the threshold reloads once into the right mode. `?mode=deck|flow` forces a mode for testing. When JavaScript is off, or `main.js` fails to boot within 3s, the page is the same scrolling document with its crawlable text and no diagrams.
- **Late frames**: `gsap.ticker.lagSmoothing(0)` is set at boot, so a throttled window catches up to real time instead of leaving a transition half done; on `visibilitychange` back to visible, in-flight panel transitions are settled to their end.

Public API, for scripted checks: `window.deck.next()`, `.prev()`, `.goTo(idOrIndex, step?, { immediate })`, `.index`, `.step`, `.panel`, `.mode`, `.replay()`. Every move emits `deck:change` on `window` with `{ panel, index, step, steps, direction }`. In flow mode `next()` and `prev()` move the current panel's strip.

### Flow mode: the phone step strip

On a phone one screen should show what one desktop screen shows: heading, figure, and the caption of the current step. A long vertical list of captions under a figure frozen at its last step does not do that, so flow mode steps too.

- The figure sits on top at one fixed height. Under it the module's `ol.viz-steps` becomes one horizontal swipe strip: one caption card per step, the next card peeking in from the right. Under the strip: a dot per step and previous / next buttons (44px targets, labelled through the `flow.prev`, `flow.next` and `flow.step` strings).
- Swiping, or tapping a dot or arrow, to card k calls `goToStep(k, { direction, animate: true })`, with the same transition the deck plays between those steps. Arrow keys work on the focused strip or controls.
- A panel is entered once, at step 0, the first time it scrolls into view. `leave()` is not called in flow mode.
- `js/flow-steps.js` owns the strip: when a module with `steps > 1` is registered in flow mode it adds `is-swipe` to the list, builds the controls after it, and watches the strip's scroll position, so dots, arrows, keys and fingers share one code path (they only scroll the strip; where it settles sets the step). When a module rebuilds the list on a language change, the strip is taken over again and the current card restored. Styling is in `css/base.css` under `html.is-flow .viz-steps.is-swipe`; with JavaScript off the list stays a plain vertical list.
- Vertical page scrolling over the strip keeps working (`touch-action: pan-x pan-y`, no touch handler that prevents default).
- For scripted checks: `window.__flowSteps.get(panelId)` returns `{ index, step, count, goTo(k) }`, and every change emits `flowsteps:change` on `window` with `{ panel, index, step, count }`. Both work in the harness with `&mode=flow`.
- Flow panels with a figure are set tighter (padding, gaps, one type step down for heading and body) so that at 390 x 844 heading, figure, strip and controls come close to one screen. Measure it per panel in both languages.

### Panel markup

```html
<section id="idea" class="panel panel--split" data-panel data-nav-group="idea"
         data-name-key="panel.idea" aria-labelledby="idea-title">
  <div class="panel__inner container">
    <div class="panel__text">
      <h2 id="idea-title" class="panel-title heading-3" data-enter data-panel-title
          data-i18n-html="idea.heading">...</h2>
      <p class="body-7 text-muted" data-enter data-i18n="idea.body">...</p>
      <p class="sr-only" data-i18n="idea.summary">Text summary of the diagram.</p>
    </div>
    <div class="panel__media"><div class="viz" data-viz="my-module"></div></div>
  </div>
</section>
```

One `h1` on the page (the hero), one `h2` with `data-panel-title` per panel. Every visible string has a key in both `js/strings/en.js` and `zh.js` and the English text repeated in the HTML for crawlers.

## The viz module contract

Mount point: `<div class="viz" data-viz="<name>"></div>` inside its panel. The loader finds every `[data-viz]`, imports `js/viz/<name>.js`, calls `init`, and registers the returned object with the deck. If the import or `init` fails, the mount stays empty, the panel gets `.no-viz` and collapses to its text column, and the deck treats it as a one-step panel.

```js
// js/viz/<name>.js
const STRINGS = { en: { /* every visible string */ }, zh: { /* same keys */ } };

export default {
  init(root, ctx) {
    // ctx.gsap               GSAP instance (window.gsap)
    // ctx.lang               'en' | 'zh'
    // ctx.mode               'deck' | 'flow'
    // ctx.reducedMotion      boolean
    // ctx.onLangChange(fn)   subscribe; fn(lang)
    // ctx.theme              'dark' | 'light' (kept current)
    // ctx.onThemeChange(fn)  subscribe; fn(theme). Needed only for canvas,
    //                        WebGL or colours computed in JS (see rule 1b)
    // Build DOM / SVG / canvas inside root only. root is sized by the panel
    // layout: fill it (width and height 100%); never use viewport units.
    return {
      steps: 3,                                   // reader steps, >= 1, equal to the brief's panel map
      enter({ direction, step, immediate }) {},   // panel became active. direction 1: from above,
                                                  // step 0, play the intro. direction -1: from below,
                                                  // step = steps - 1, show it settled at once.
      goToStep(i, { direction, immediate }) {},   // move within the panel; any i may be requested
      leave({ direction }) {},                    // stop loops, pause canvases, settle tweens
      setLang(lang) {},                           // re-render text in place, keep the step
      destroy() {},
    };
  },
};
```

In flow mode `enter` is called once, when the panel scrolls into view, with step 0; `goToStep` is then called by the swipe strip, exactly as the deck calls it. There is no "final state only" branch.

## Authoring rules

1. **Own only your files**: `js/viz/<name>.js` and `css/viz/<name>.css`. Namespace every rule under `.viz[data-viz="<name>"]`. Every colour is a semantic token (`var(--ok)`, `var(--text-faint)`, `currentColor`), in CSS, in SVG attributes and in colours set from JavaScript; never a literal colour value.
1b. **Themes.** The page has a dark and a light theme (`data-theme` on `<html>`). SVG and HTML modules that colour everything through tokens need no theme code: the browser recolours them when the theme changes, in any step, mid-tween included. A module that paints pixels (canvas, WebGL) or reads a computed colour into JavaScript must read colours with `getComputedStyle(root).getPropertyValue('--ok')`, subscribe with `ctx.onThemeChange(fn)` and repaint the current step in `fn`; the subscription is removed for you on `destroy`. `theme:change` on `document` carries `{ theme }` for code outside modules. Check every module in both themes in the harness (`&theme=light`).
2. **State is a function of the step.** Write one `render(step, { animate })`: each step is a complete, composed state reachable from any other step. Moving by one plays an authored transition (0.6 to 1.2s); jumps and `immediate: true` set the state at once. Kill running timelines first, then set every property any transition animates, containers included: a killed crossfade otherwise leaves its group half transparent (the example module once kept its scene at 0.2 opacity after a jump during the reduced-motion crossfade). Cumulative stories keep earlier layers visible.
3. **One progress value per object.** Parts of one object (a line and the dot at its head, a bar and its label) are positioned from the same tweened value inside one `apply()` function, never by separate tweens. Separate timelines drift: the dot runs ahead and the line follows.
4. **Captions are HTML**, rendered by the module for the active step: step indicator `2 / 6` in mono, a title, one or two sentences, using `.viz-caption`, `.viz-caption__step`, `.viz-caption__title`, `.viz-caption__text`. Never bake text into canvas.
5. **Flow mode** runs the same `render(step, { animate })` from step 0, transitions included. Three rules make the swipe strip work:
   - **Figure box.** Everything the module draws except the caption list (figure, legend, counters) fits a box `max(300px, min(460px, 56svh))` tall and has the same height at every step and in both languages, so the page does not jump while swiping. Width is the mount width (342px at 390 x 844). Design a phone layout per step for that box: show what the step is about and drop or shrink the rest. A figure that is naturally landscape may use a shorter fixed box that it fills (the example module's chart is 16:9 under the cap); a figure never sits small inside an empty box. Nothing is listed under the figure except the captions.
   - **The list.** Build `ol.viz-steps > li.viz-caption` with every caption in order (step counter, title, text), on `init` and on `setLang` only, never in `render`: a rebuilt list would interrupt a swipe. It is the last child of the mount.
   - **The shell owns the list's look.** Module CSS does not style `.viz-steps` or its `li`; module JS does not move, hide or reorder it.

   No horizontal overflow at 390px (`scrollWidth === clientWidth`). Check 390 x 844, 360 x 740 and 414 x 896, both languages and both themes: every step reached by swiping forwards, backwards and by dot jumps; figure height constant; a swipe interrupted midway settles on the right step; a language switch keeps the step.
6. **Reduced motion**: settled states with an opacity crossfade only; no travel, no idle loops.
7. **Idle life**: after a step settles, a restrained loop may keep the scene alive (a slow pulse, packets along an edge). Start loops in `enter`, stop them in `leave`. Canvas work caps device pixel ratio at 2.
8. **Performance**: animate `transform`, `opacity` and SVG stroke properties; prefer SVG with a `viewBox` for diagrams, HTML for long labels, canvas only for particle fields.
9. **Text in diagrams** is real text (SVG `<text>` or HTML), at least 12px rendered at 1280x720 and at 390px in flow mode, and fits in both languages (design for the longer English labels). With SVG, compute the rendered scale and set label size from it.
10. **Accessibility**: the mount has an `aria-label` summary or a visually hidden summary in the panel; decorative canvases are `aria-hidden`.
11. **Example data** carries an "Illustration" tag (`.tag.tag--illustration`); no invented result numbers. Nothing else is printed under a figure: no source, run or commit line unless the brief asks for one.
12. **Fill the mount.** Measure the root with `getBoundingClientRect` or a `ResizeObserver`; report "container W x H, figure W x H".

`templates/js/viz/example-steps.js` follows every rule and is the starting point for a new module.

## The harness

`dev/harness.html?viz=<name>&lang=en|zh&mode=deck|flow&rm=0|1&theme=dark|light` mounts one module inside a live copy of its real panel from `index.html` (same markup and CSS, heading included) with the real deck controller and a toolbar: module picker, previous and next step, step counter, replay entrance, language, mode, reduced motion, load state, viewport and mount size. In flow mode the swipe strip drives the steps and the toolbar's previous and next move the strip. Module and stylesheet are cache-busted, so the harness always runs the latest code.

Use it for every module, at every viewport in the QA matrix, in both languages and both themes, in flow mode at 390x844 and with `rm=1`, before looking at the module in the full page (`index.html#<panel id>`).

## Adding a panel or a module

1. Add the panel to the brief's panel map first (id, layout, module, steps).
2. Copy the closest panel in `index.html`; give it a unique `id`, `data-name-key`, `aria-labelledby`, `data-nav-group`.
3. Add every key to both string files.
4. For a module: copy `js/viz/example-steps.js` and `css/viz/example-steps.css` to the new name, add `<link rel="stylesheet" href="css/viz/<name>.css">` to the head, and the mount to the panel.
5. Open the harness, then the page, then run `dev/audit.js`.
6. Rebuild the CJK subset if Chinese copy changed.
