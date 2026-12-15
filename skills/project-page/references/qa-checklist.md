# QA checklist

Run this before showing the page to the user, again before the first public push, and the live part after every deploy. When review finds a problem that no check caught, add a check (to `dev/audit.js` if it can be scripted, to this list if not).

## Viewport matrix

Deck mode at each of these, flow mode at the phone size. The full matrix is viewport x language x theme: every size below, in English and Chinese, in the dark and the light theme (`?theme=dark`, `?theme=light`), unless the brief records a single theme.

| Size | Why |
|---|---|
| 1280 x 720 | smallest deck target: everything must fit without internal scrolling |
| 1440 x 900 | common laptop |
| 1536 x 864 | common Windows laptop at 125 percent scaling |
| 1920 x 1080 | desktop monitor: centred content versus edge-bleeding images collide here |
| 2560 x 1440 | large monitor: root font steps up, columns widen |
| 390 x 844 | phone, flow mode: no horizontal overflow, every diagram in its final state |

The source page was tested only at the first two sizes before launch; at 1920 wide the hero headline ran over the photograph, because the content was centred while the photograph was pinned to the viewport's right edge. Anything positioned against the viewport edge while the content column is centred must be tested at 1536, 1920 and 2560; above the container width the two drift apart.

Also check: a tablet in deck mode (1024 x 768), a short laptop window (1280 x 600, deck panels step type down), and `?mode=flow` on desktop.

## Both themes

Every check that looks at colour or images runs in both themes: the audit (contrast differs per theme), the hero probe (dark text fails over dark or busy pixels; light text fails over bright ones), screenshots of every panel, and the harness for every module (`&theme=light`).

- [ ] No flash of the wrong theme: open `index.html?theme=light` (and, with a stored dark choice, a plain reload); `data-theme` is set by the inline script in `<head>` before the stylesheets, and the first painted frame is already the right background. Throttle the network to make a flash visible.
- [ ] The toggle switches every colour, the meta `theme-color`, and every image with `data-src-light`, without resetting the step or the language; `aria-pressed` and the label follow.
- [ ] The choice persists across a reload and a deep link; `?theme=` overrides it while it stays in the URL, without being stored; pressing the toggle stores the choice and drops `?theme` from the URL.
- [ ] With `data-theme-default="auto"` and no stored choice, the page follows the operating system and changes live when it does.
- [ ] Masked photographs meet the page background without a visible rectangle in either theme (per-theme images or framed images, see `visual-system.md`).
- [ ] The 404 page and the harness honour the theme.

## Both languages

Every check runs in English and in Chinese (`?lang=zh`). Line counts and breaks differ: a heading that fits in two lines in English can take three in Chinese, and Chinese labels are shorter, so a diagram designed for Chinese overflows in English. Check that Chinese headings use the serif subset (not a fallback) and are never italic, and that the head metadata switches (title, description, `og:locale`).

## The audit script

On `index.html`, in the browser console, at every size in the matrix:

```js
await import('./dev/audit.js').then(m => m.all())   // dark and light, EN and ZH; m.both() runs the current theme only
```

It visits every panel in both languages and reports per panel: text extent against the viewport (`OVER` if text leaves the panel or runs under the nav), title size and line count, mount size, `PHOTO-TEXT FAIL` for any photograph overlapping a text box (unless the frame is marked `data-photo-overlay="by-design"`), and `MIN-TEXT FAIL` for any visible text rendered under 12px, SVG text included. `CONTRAST FAIL` lists visible text below 4.5:1 (3:1 at 24px and up) at the panel's first and last step, with the colour multiplied through every ancestor's opacity (group opacity used for dimming is the usual cause) against the nearest opaque background; decorative glyphs opt out with `data-contrast="by-design"`. A `chrome:` line covers the nav and rail. The target is a report with no `OVER`, no `FAIL`, every title at most two lines, and every mount at a size the module fills.

When an automated or outside review arrives on the pull request, reproduce each finding before fixing it and record the before and after measurement; add a check here or to the audit for every finding that was real.

## The hero probe

The audit treats the hero photograph's box overlap as intended; whether any pixel near the text actually drops its contrast is measured by `dev/hero-probe.js`, on `index.html` with the real hero image (both theme versions), at every size in the matrix, in both languages and both themes:

```js
const m = await import('./dev/hero-probe.js');
m.line(await m.probe())   // subject region from the img's data-subject, or pass { subject: { x0, x1, y0, y1 } }
```

It samples the image through `object-fit: cover`, `object-position` and the CSS mask model, and reports the headline line count, `clr` (smallest distance in px from any text box to a visible pixel that, blended with the page background through the mask, would drop that box's text below 4.5:1 against its own colour; gradient text uses its weakest stop), the box area and the area at half mask strength or more as percentages of the viewport, and whether the subject region is inside the crop. Targets, agreed as numbers on both sides:

- [ ] Headline at most two lines.
- [ ] `clr` at least 24 (or `null`: no pixel fails anywhere), in both themes.
- [ ] Visible photograph area (`half`) at least 27 percent of the viewport (agree the number with the user; do not reach clearance by shrinking the picture).
- [ ] Subject region inside the crop and 100 percent visible.

If a fix is needed, prefer moving the image below the headline and cropping its sides over making it narrower. When you change the hero mask in `css/base.css`, change the probe's mask model with it.

## Interaction

- [ ] Boots in deck mode with no console errors or warnings from the page's own code.
- [ ] One wheel flick moves exactly one step, including fast trackpad flicks with inertia.
- [ ] Keys: `ArrowDown/Up`, `PageDown/Up`, `Space`, `Shift+Space`, `Home`, `End`.
- [ ] Touch swipe on a touch device or emulation: one swipe moves exactly one step.
- [ ] Tap test on a real tablet in deck mode: a tap on a nav link, the language toggle and the motion toggle fires once (the touch Observer needs `allowClicks: true`; synthetic events on a desktop only approximate this). Tap the language toggle once: it must switch once and stay switched, not switch and switch back (the duplicate-click guard in `js/deck.js`).
- [ ] Leave a panel and come back by step, by `immediate` jump and by hash link: anything measured and stored inline (the hero's `--hero-h1-bottom`, the photo box top) is unchanged. Transitions clear only the properties they set, never `clearProps: 'all'`.
- [ ] Every multi-step panel: forwards through every step, backwards through every step, jump to it from the rail and the nav, rapid flicks in both directions. No stuck or half-finished state.
- [ ] Hash deep links: `index.html#<id>` opens that panel settled; the hash follows the reader. Deep links and `immediate` jumps must not depend on a tween finishing: load a deep link in a background tab, then switch to it, and it must already be settled.
- [ ] No other panel shows through: inactive panels have `opacity: 0` as well as `visibility: hidden` (a child with its own `visibility: visible` shows through a hidden parent).
- [ ] Rail: one tick per panel, labels in both languages, current panel and `n / N`.
- [ ] Nav: current section highlighted; mobile menu opens, traps nothing, closes with `Escape`.
- [ ] Language toggle: every visible string switches, including inside diagrams, without resetting the step.
- [ ] Motion toggle: reloads into reduced motion and back; `?rm=1` and `?rm=0` work; the stored choice persists.
- [ ] Reduced motion: every step shows its settled state; no travel, no loops.
- [ ] Flow mode: panels stack, diagrams show their final state with all captions; no horizontal scroll at 390px.
- [ ] JavaScript disabled: a readable scrolling document.
- [ ] Every animation watched in a visible, focused browser window (see `motion.md`). The reviewer's own look is the acceptance test; any agent report that says "could not watch real motion" lists the first places to look.
- [ ] Reduced motion tested on purpose, and the default checked on a machine or session that reports `prefers-reduced-motion` without the reader choosing it (remote desktop, managed Windows): the page follows the agreed motion policy and the toggle is visible.
- [ ] Keyboard focus visible; skip link works; one `h1`, one `h2` per panel; every diagram has a text summary.

## Content

- [ ] Every number appears in the source document (check against the list in the brief).
- [ ] Unbuilt work in conditional voice; every schematic figure labelled "Illustration".
- [ ] Words of position (above, below, next, higher) match the diagrams in both languages.
- [ ] Names, affiliations and roles exactly as agreed; existing work credited as "in place".
- [ ] Copy budget met everywhere; the ten-second retell test passed for every panel.
- [ ] No unreplaced `{{PLACEHOLDER}}` (`grep -rn "{{" index.html 404.html sitemap.xml js/strings`).

## Live checks after deploy

Run against the live URL, not the local copy:

- [ ] The page, `?lang=zh`, and a deep link all load; no console errors.
- [ ] HTTP status 200 for the page, the PDF, every font, every image, `sitemap.xml`, `vendor/*.js`; 404 for a made-up path, and the 404 page is styled.
- [ ] Title, description and canonical are correct in the served HTML (`curl -s <url> | grep -E "<title>|description|canonical"`).
- [ ] The social card renders in a link preview (absolute `og:image` URL, 1200 x 630).
- [ ] Fonts load from the site itself (no font CDN requests).
- [ ] The repository contains no internal working files (brief, reference screenshots, tool configuration).
