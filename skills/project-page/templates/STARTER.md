# Project page starter

A static, bilingual (English and Simplified Chinese), paged project page with no build step. Copy this folder into a new repository, then follow the steps below. Rename this file to `README.md` in the new project if you like (it is called `STARTER.md` here because the skills library reserves `README.md`).

## 1. Fetch dependencies

```bash
pip install fonttools brotli          # only for the Chinese heading font subset
python tools/fetch-deps.py            # GSAP 3.15.1, Geist, Geist Mono, Newsreader, Noto Serif SC
```

The script downloads pinned versions from their official sources, checks every SHA-256, writes each licence next to its files, and builds `assets/fonts/NotoSerifSC-500-subset.woff2` when fontTools is available. `--no-cjk` skips the 25 MB Chinese source font. Commit `vendor/` and `assets/fonts/` with the site: the Pages workflow publishes what is in the repository.

## 2. Run

```bash
python -m http.server 5190 --bind 127.0.0.1
```

Open http://localhost:5190/. A first visit shows the light theme with motion on. Useful parameters: `?lang=zh`, `?rm=1` (reduced motion, `?rm=0` clears the stored choice), `?mode=flow` or `?mode=deck`, `?theme=dark` or `?theme=light` (overrides the stored choice for that visit), `#<panel id>` (deep link). `launch.example.json` is a ready `.claude/launch.json` for preview tools.

In the console: `deck.next()`, `deck.prev()`, `deck.goTo('idea', 2)`, and the layout audit:

```js
await import('./dev/audit.js').then(m => m.all())   // both themes; m.both() for the current theme
```

and the hero probe, once the real hero image is in place (set `data-subject="x0,y0,x1,y1"` on its `img` to the region of the picture that must stay in view, as fractions of the image):

```js
const m = await import('./dev/hero-probe.js'); m.line(await m.probe())
```

Targets at every size from 1280 x 720 to 2560 x 1440, in both languages and both themes: headline at most two lines, `clr` (distance from text to the nearest pixel that would drop that text below 4.5:1) at least 24px, visible photograph (`half`) at least 27 percent of the viewport, subject fully in the crop.

## 3. Replace the look, then the placeholders

The colours, typefaces and heading accent in `css/tokens.css` are a starting point. Before building any panel, replace them with the visual direction recorded in section 4 of the brief (palette for both themes, fonts in `tools/fetch-deps.py` and `tools/build-cjk-subset.py`, the `em.accent` treatment, radii), and keep the two `theme-color` literals in the head scripts of `index.html` and `404.html` in step with `--bg`. A page that still looks like this starter is not finished.

Search for `{{` in `index.html`, `404.html`, `sitemap.xml` and `js/strings/`. The canonical URL is absolute and ends in `/`; write it only once the repository's final owner and domain are known. The placeholder copy states the copy budget for its own slot: replace it with real copy that obeys the same rule. The deploy workflow fails while any `{{PLACEHOLDER}}` remains, while `index.html` still uses `placeholder.svg` or `placeholder-light.svg`, while `js/strings/` still holds the placeholder alt text ("Placeholder", "占位") or the sample references ("Author et al."), and while the file named in `og:image` is missing or empty: replace every photograph (`data-src-dark` / `data-src-light` and the `<noscript>` copy), its alt text in both languages, the references, and add the social card.

Settings in `localStorage` (language, theme, motion) are stored under a per-site prefix (`js/store.js`): every project site under one `<owner>.github.io` shares one `localStorage`. `index.html` derives the prefix from its directory; `404.html` takes it from `data-site="{{BASE_PATH}}"`, which must equal that directory. For a single-theme site, remove both theme toggles and add `data-theme-lock` next to `data-theme-default` on `<html>` in `index.html` and `404.html`.

## 4. Add a panel

1. Copy the panel in `index.html` whose layout you need: `panel--hero`, `panel--center panel--rq` (question with "In full"), `panel--split` (text + diagram), `panel--wide` (wide diagram), `panel--stack panel--eval` (stepper, `data-stages`), `panel--media` (text + photograph), `panel--collab` (people + final call to action), `panel--refs`.
2. Give it a unique `id`, `aria-labelledby`, `data-name-key="panel.<id>"` and a `data-nav-group`.
3. Keep one `h2` with `data-panel-title`, mark entering items with `data-enter`, add a `.sr-only` summary for any diagram.
4. Add every `data-i18n` key to both `js/strings/en.js` and `js/strings/zh.js`.

## 5. Add a diagram module

1. Copy `js/viz/example-steps.js` and `css/viz/example-steps.css` to `js/viz/<name>.js` and `css/viz/<name>.css`; rename the CSS namespace.
2. Link the stylesheet in the `<head>` of `index.html` and put `<div class="viz" data-viz="<name>"></div>` in the panel's `.panel__media`.
3. Develop in the harness: `dev/harness.html?viz=<name>` (add `&lang=zh`, `&mode=flow`, `&rm=1`, `&theme=light`).
4. Keep the contract: `render(step)` with every step reachable from any other, one progress value per object, HTML captions, both languages in `STRINGS`, reduced motion crossfades only. Flow mode (phones): start at step 0, keep the figure at one height at every step inside the box `max(300px, min(460px, 56svh))`, and build `ol.viz-steps` with every caption as the last child of the mount without styling it; `js/flow-steps.js` turns it into the swipe strip. Check it with `&mode=flow` at 390 x 844.

## 6. Language

Every visible string lives in `js/strings/en.js` and `zh.js` (keys referenced by `data-i18n`, `data-i18n-html` for strings with the accent `<em>`, and `data-i18n-attr` for attributes). Module strings live in each module's `STRINGS`. Write the Chinese from the meaning, not word for word from the English, and give both languages a humanizer pass before review. The language comes from `?lang=`, then the stored choice, then English; switching updates the head metadata too. After changing any Chinese text, rerun `python tools/build-cjk-subset.py`.

## 7. Deploy (GitHub Pages)

1. Settings > Pages > Source: GitHub Actions (or `gh api -X POST repos/<owner>/<repo>/pages -f build_type=workflow`).
2. Push to `main`. `.github/workflows/pages.yml` checks that dependencies were fetched, that no `{{PLACEHOLDER}}`, placeholder photograph, placeholder alt text or sample reference remains, and that the `og:image` file exists, then publishes only `index.html`, `.nojekyll`, `assets/`, `css/`, `js/`, `vendor/`, and `404.html`, `sitemap.xml`, `robots.txt` if they exist (a noindex page deletes `sitemap.xml`).
3. Check the live URL: page, `?lang=zh`, PDF, fonts, images, sitemap, a made-up path for the 404 page.

`docs/` (brief, source notes), `.claude/` and `tools/.cache/` are in `.gitignore`: internal working files never belong in a public repository.

## Layout

```
index.html              the page: eight panels, one per layout type
404.html, sitemap.xml   replace {{BASE_PATH}} / {{CANONICAL_URL}}
css/tokens.css          colour tokens per theme (light, dark), fonts, type scale, spacing, text styles: replace with the page's own direction
css/base.css            reset, deck and panel layouts, nav, rail, components
css/viz/<name>.css      one stylesheet per diagram module
js/main.js              boot: deck, nav, language, theme and motion toggles, hero measure, viz loader
js/deck.js              paged deck controller (steps, input, hash, rail, flow mode)
js/flow-steps.js        flow mode: step captions as a swipe strip that drives the figure
js/i18n.js              t(), setLang(), onLangChange(), head metadata
js/theme.js             getTheme(), setTheme(), onThemeChange(), toggles, per-theme images
js/store.js             storeKey(): per-site localStorage keys
js/strings/en.js, zh.js all page strings
js/viz/example-steps.js reference diagram module (3 steps)
dev/harness.html        one module at a time, with step controls
dev/audit.js            fit, photo-over-text, minimum text size and contrast audit (all(): both themes)
dev/hero-probe.js       hero contrast clearance, visible photo area and subject crop, any image
dev/photo-probe.js      text over any photograph, pixel by pixel through its CSS masks (the audit runs it)
dev/colour.js           colour parsing and compositing shared by the dev tools
tools/fetch-deps.py     pinned downloads with SHA-256 checks
tools/build-cjk-subset.py  Chinese heading font subset
assets/img/placeholder.svg, placeholder-light.svg  stand-ins for photographs (dark, light): replace with real images
```
