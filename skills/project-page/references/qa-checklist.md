# QA checklist

Run this before showing the page to the user, again before the first public push, and the live part after every deploy. When review finds a problem that no check caught, add a check (to `dev/audit.js` if it can be scripted, to this list if not).

## Viewport matrix

Deck mode at each of these, flow mode at the phone size:

| Size | Why |
|---|---|
| 1280 x 720 | smallest deck target: everything must fit without internal scrolling |
| 1440 x 900 | common laptop |
| 1536 x 864 | common Windows laptop at 125 percent scaling |
| 1920 x 1080 | desktop monitor: centred content versus edge-bleeding images collide here |
| 2560 x 1440 | large monitor: root font steps up, columns widen |
| 390 x 844 | phone, flow mode: no horizontal overflow, every diagram in its final state |

The source page was tested only at the first two sizes before launch; at 1920 wide the hero headline ran over the photograph, because the content was centred while the photograph was pinned to the viewport's right edge.

Also check: a tablet in deck mode (1024 x 768), a short laptop window (1280 x 600, deck panels step type down), and `?mode=flow` on desktop.

## Both languages

Every check runs in English and in Chinese (`?lang=zh`). Line counts and breaks differ: a heading that fits in two lines in English can take three in Chinese, and Chinese labels are shorter, so a diagram designed for Chinese overflows in English. Check that Chinese headings use the serif subset (not a fallback) and are never italic, and that the head metadata switches (title, description, `og:locale`).

## The audit script

On `index.html`, in the browser console, at every size in the matrix:

```js
await import('./dev/audit.js').then(m => m.both())
```

It visits every panel in both languages and reports per panel: text extent against the viewport (`OVER` if text leaves the panel or runs under the nav), title size and line count, mount size, `PHOTO-TEXT FAIL` for any photograph overlapping a text box (unless the frame is marked `data-photo-overlay="by-design"`), and `MIN-TEXT FAIL` for any visible text rendered under 12px, SVG text included. The target is a report with no `OVER`, no `FAIL`, every title at most two lines, and every mount at a size the module fills.

## Interaction

- [ ] Boots in deck mode with no console errors or warnings from the page's own code.
- [ ] One wheel flick moves exactly one step, including fast trackpad flicks with inertia.
- [ ] Keys: `ArrowDown/Up`, `PageDown/Up`, `Space`, `Shift+Space`, `Home`, `End`.
- [ ] Touch swipe on a touch device or emulation.
- [ ] Every multi-step panel: forwards through every step, backwards through every step, jump to it from the rail and the nav, rapid flicks in both directions. No stuck or half-finished state.
- [ ] Hash deep links: `index.html#<id>` opens that panel settled; the hash follows the reader.
- [ ] Rail: one tick per panel, labels in both languages, current panel and `n / N`.
- [ ] Nav: current section highlighted; mobile menu opens, traps nothing, closes with `Escape`.
- [ ] Language toggle: every visible string switches, including inside diagrams, without resetting the step.
- [ ] Motion toggle: reloads into reduced motion and back; `?rm=1` and `?rm=0` work; the stored choice persists.
- [ ] Reduced motion: every step shows its settled state; no travel, no loops.
- [ ] Flow mode: panels stack, diagrams show their final state with all captions; no horizontal scroll at 390px.
- [ ] JavaScript disabled: a readable scrolling document.
- [ ] Every animation watched in a visible, focused browser window (see `motion.md`).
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
