# Motion

On a project page the animations carry the explanation. That changes three things compared with a marketing page: every motion must explain something, the reduced-motion version must be a complete page rather than an empty one, and motion must be verified by watching it, not by looking at screenshots.

## Principles

1. **Every animation answers "what does this explain?"** Write the sentence ("This shows that a correction flags every conclusion built on it") in the brief, next to the module. No sentence, no animation. Decorative motion either gets labels that make it explanatory or is cut.
2. **One step, one change.** Each reader step adds one layer or changes one state. A step that moves five things at once explains none of them.
3. **State changes in colour, on the same object.** A trace that is green while healthy turns red at the instant of failure; a corrected path continues in the corrected colour. The four state colours are fixed for the whole page (see `visual-system.md`).
4. **Weighted, decelerating motion.** Transitions of 0.6 to 1.2s on the project curve (`--ease`, `expo.out` or `power3.out` in GSAP), settling into place. Nothing bounces, nothing jitters, nothing loops fast.
5. **Interruptible.** A fast reader can flick again mid-transition. Every module kills running timelines before starting the next and can render any step instantly.
6. **One progress value drives one object.** Line and head dot, bar and label, ring and marker are computed from the same tweened value in one function. Separate timelines drift apart visibly.
7. **State is a function of the step.** Forwards, backwards, jumps from the rail and rapid flicks always land on a complete, composed state.
8. **Idle life is restrained.** After a step settles, at most a slow pulse or a few packets drifting along an edge. Loops run only between `enter` and `leave`.
9. **Cheap properties only.** `transform`, `opacity`, SVG stroke properties. No layout-triggering animation. Canvas capped at device pixel ratio 2.
10. **Panel transitions belong to the deck**, step transitions to the module, entry stagger to `data-enter`. Do not animate the same element from two places.

## Reduced motion policy

The usual policy, "follow `prefers-reduced-motion`", turns the explanation off for every reader whose operating system has the setting on, often without them knowing. For a page whose animations are the content, decide explicitly with the user (intake question 9). The scaffold implements this decision:

- **Motion is on by default**, whatever the operating system setting.
- **The reader chooses**: a pause/play toggle in the nav and the mobile menu stores `motion = "reduced" | "full"` in `localStorage` (under the site's key prefix, see `js/store.js`) and reloads; the button's label stays "Reduce motion" and `aria-pressed` carries the state, so every module re-initialises cleanly in the chosen state.
- **URL overrides**: `?rm=1` forces reduced motion, `?rm=0` clears the stored choice. The toggle removes `?rm` from the URL so the stored choice wins.
- **A hint, not a banner**: when the operating system asks for reduced motion and the reader has not chosen yet, the toggle gets an accent outline (`html.motion-hint`).
- **The decision is made before first paint** by the inline script in `<head>` (class `reduced-motion` on `<html>`), so CSS and JavaScript agree; there is deliberately no `@media (prefers-reduced-motion)` block in the CSS.
- **Reduced motion is a complete version**: every step shows its settled final state; transitions become short opacity crossfades (300ms for panels, about 350ms inside modules); no travel, no idle loops, no word-by-word reveal; CSS animations end immediately.

If the user prefers the conventional policy, change the inline script to add `reduced-motion` when the media query matches, and drop the hint.

## Verification in a visible browser

Browsers throttle hidden, minimised or fully occluded windows to one or two frames per second, and some pause `requestAnimationFrame` entirely. In that state animations stall or jump to the end, and a test that "passes" proves nothing. Static screenshots also miss timing, synchronisation between parts, and transitions that stick halfway.

- Watch every module, every step, forwards and backwards, in a browser window that is visible on screen and in front. Note what you saw: "line and dot stay together", "red appears exactly at the failure point", "flag fades in after the line settles".
- Flick rapidly several times in a row, then step backwards rapidly: nothing may stick between states.
- Check `document.visibilityState === "visible"` in scripted checks; if the pane is hidden, say that motion was not verified rather than reporting success.
- When a subagent cannot see real motion (for example its browser pane is hidden), it must say so in its report; the lead then watches those modules personally.
- Measure synchronisation when it matters: sample positions over a transition (for example, distance from the head dot to the end of the drawn line stays under 1.5px), and give that as the acceptance criterion.
- Run the visual review once after all edits have finished, not while other agents are still changing shared files.

## GSAP notes

- Load the UMD builds of `gsap.min.js` and `Observer.min.js` with classic `defer` scripts before the module script; modules get GSAP as `ctx.gsap`.
- No ScrollTrigger and no smooth-scroll library: the deck is driven by `Observer` (wheel, touch) and key events.
- `gsap.ticker.lagSmoothing(0)` at boot: a late frame catches up to real time instead of advancing 33ms, so a throttled window never leaves a panel change half done.
- `CustomEase` is not loaded; `expo.out` and `power3.out` approximate `cubic-bezier(0.22, 1, 0.36, 1)`.
