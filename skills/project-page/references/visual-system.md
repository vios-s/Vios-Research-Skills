# Visual system

The scaffold's `css/tokens.css` implements everything here; change values there, never inline. The base is Part B of the vendored `landing-page-design` skill (`third_party/landing-page-design/UPSTREAM_SKILL.md`): type scale, named text styles, spacing tokens, radius, flat backgrounds, borders, motion curve, floating nav, states, the 390px check. The overrides below are deliberate for research pages.

## Overrides of the upstream skill

| Upstream rule (Part B) | Project page rule | Why |
|---|---|---|
| One typeface per site; never italic | Editorial serif for display and the four largest headings, a sans for body and UI, a mono for labels and data; one italic accent phrase per heading | Research audiences read editorial typography as serious; the italic accent marks the one word that carries the meaning |
| Follow `prefers-reduced-motion` | Motion on by default, explicit toggle, `?rm=1`, complete static version (see `motion.md`) | The animations carry the explanation |
| Landing page sections (pricing, testimonials, FAQ, sign-up) | Left out | A project page has one action and no conversion funnel |
| Proof signal under the hero CTA | A byline: authors and affiliations | Credit is the proof |

Everything else in Part B applies as written.

## Tokens

Colour (dark theme, all flat):

| Token | Value | Use |
|---|---|---|
| `--bg` | `#000000` | page |
| `--surface-1/2/3` | `#131209`, `#181818`, `#1F1F1F` | raised surfaces, hovers |
| `--stroke-1/2` | `#272727`, `#313131` | 1px rules and borders |
| `--text`, `--text-muted`, `--text-faint` | `#F4F2EC`, `#9B9B9B`, `#868686` | three text levels only: 18.76, 7.56 and 5.77 to 1 on `--bg`; faint stays at least 4.53:1 on every surface |
| `--mark-faint` | `#6B6B6B` | non-text marks only (past rail ticks, chip dots): 3.94:1, never text |
| `--accent` | `#F5B860` | the single accent: primary button, active states, travelling pulse |
| `--hue-a/b/c` | amber, teal, violet | parallel things (three agents, three groups, three branches) |
| `--ok` | `#8FE3A1` | normal, healthy, verified |
| `--danger` | `#FF6A55` | failure, refuted |
| `--flag` | `#F5B860` | flagged for review |
| `--fix` | `#5FD4C2` | corrected |

Every text use reaches 4.5:1 on its own surface (3:1 at 24px and up). De-emphasise by colour (muted, faint), never by group opacity on readable text: `dev/audit.js` multiplies ancestor opacity in and reports `CONTRAST FAIL`.

The four state colours have a fixed meaning on every panel (see `explaining-science-simply.md`, technique 6). Colour is never the only carrier of meaning: pair it with a label or a shape. No gradients on sections or cards; soft glows are allowed inside diagrams and as an image mask.

Spacing: 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96 px (`--space-25` to `--space-900`), nothing else. Radius: Tailwind steps. Motion: `--ease: cubic-bezier(0.22, 1, 0.36, 1)`; in GSAP use `expo.out` or `power3.out`, which match it closely (CustomEase is not used).

Layout: content column `--container` 1200px (1360 above 1800px wide, 1700 at 2560x1440 where the root font also steps up by a quarter), wide diagrams `--container-wide`, body measure 680px, heading measure 880px, hero heading up to 960px.

## Typography

### Latin

| Role | Face | Token | Notes |
|---|---|---|---|
| Display, heading-1 to heading-4 | Newsreader (variable, optical size axis), 400 to 500 | `--font-display` | tight tracking; `display-1` is 72/72 at 1280px and up, stepping down on narrower or shorter screens |
| Accent phrase | Newsreader italic in `--accent` | `<em class="accent">` | at most one per heading, never in body copy |
| Body, UI, captions, buttons | Geist (variable) | `--font-sans` | named text styles only (`body-3`, `caption-4`, ...) |
| Eyebrows, labels, data, diagram annotations | Geist Mono | `--font-mono` | add `.mono`, `.mono.upper` for eyebrows |

Short screens (height up to 820px) take headings one step down so every panel fits 1280x720.

### Chinese

- Headings: Noto Serif SC at weight 500, served as a woff2 subset that contains only the characters the page uses (`tools/build-cjk-subset.py`, rerun whenever Chinese copy changes). Fallback: `"Songti SC", "Source Han Serif SC", "STSong", "SimSun"`.
- Body and UI: system sans (`"PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans SC"`).
- One type step smaller than English for headings, line height 1.25, no letter spacing, `line-break: strict`.
- Never heavier than 500: a system CJK font at 600 looks heavy and crude.
- Never italic. In Chinese the accent phrase is colour only.
- Keep field terms in English where researchers would (model names, units, instrument names); names stay in Latin script.
- No runtime font CDN: every font is self-hosted.

## Copy budget

Write the numbers into the brief. Without numbers, both languages drift long.

| Slot | English | Chinese |
|---|---|---|
| Panel heading | at most 12 words, at most 2 lines at 1280px | at most 22 characters |
| Panel body | at most two short sentences | at most two short sentences |
| Step caption | title of at most 6 words, plus at most two sentences | title of at most 12 characters, plus at most two sentences |
| Hero sub | one or two sentences, at most 680px wide | same |
| Long formal statement | under an "In full" label, body size, muted | under "完整表述" |

If a source sentence is longer, cut it; never shrink the type to fit. Copy style: sentence case headings, no filler words, no exclamation marks, no dashes as sentence punctuation (prefer the unhyphenated rewrite).

Words of position must match the diagram: when a diagram changes direction (a ladder flipped so level 1 is at the top), search the copy in both languages for "above", "below", "higher", "next", "before", "after", "上", "下", "之上", "下一步" and fix each.

## Imagery rules

- **Every panel carries a visual**: a diagram module or a photograph.
- **Photographs at full strength in their own area**: opacity 1, beside or below the text (the hero's photograph starts below the headline). Text may meet a photograph only on its own dark negative space, measured clear of lit pixels. At most a soft edge mask into the black page. Never a photograph at 20 to 45 percent opacity behind text.
- **A dark page needs bright images.** The subject is bright; the image brings its own black negative space. Check exposure numerically (`image-generation.md`).
- **Tie images to the content, not the viewport edge.** With a centred content column, an image anchored to the viewport edge drifts towards the text above the container width (1920, 2560). Position it from the container or from measured text: the scaffold's hero sets `--hero-h1-bottom` and `--hero-clear-x` from the rendered headline (`initHeroMeasure()` in `js/main.js`), starts the photograph below the headline at half the content width, and keeps the text under the headline in the left 46 percent.
- **Overlap fixes keep the showpiece.** Write the target on both sides: no lit pixel within 24px of any text AND a minimum visible image area (the source hero: at least 27 percent of the viewport). Prefer a vertical rule (image below the headline, `object-fit: cover`, cropped at the sides) over shrinking the image into the space beside the text. `dev/hero-probe.js` measures both with any image; mark the part of the picture that must stay in view with `data-subject` on the `img`.
- **Missing files must not break the layout**: images use `onerror="this.remove()"`, and `.photo-frame:not(:has(img))` collapses the frame.
- **Photographs are illustrations** unless they are real photographs of the real thing: alt text starts with "Illustration:", and none is captioned as a real facility.
- **Text inside diagrams is at least 12px rendered**, measured by `dev/audit.js` at the smallest target viewport; SVG text scales with its viewBox and silently drops below 12px (the example module sets its label size from the rendered scale).
- **Diagrams fill their mount.** Report "container W x H, figure W x H" in reviews; a first version that uses 40 percent of its mount is the most common defect.
- **Icons**: Phosphor inline SVG only where needed; diagram glyphs may be custom. No emoji, no stock icon grids, no purple-blue gradient blobs, no glassmorphism.

## Panel layouts in the scaffold

| Class | Use |
|---|---|
| `panel--hero` | full-viewport opener; text in the upper part (`max(panel padding, 15vh)`); photograph below the headline from half the content width to the viewport's right and bottom edges, top edge measured from the headline, masked clear for 24px around the text |
| `panel--center panel--rq` | the reader's question, large, with words lighting in sequence (`data-tagline`), "In full" under it, photograph lower right |
| `panel--split` | text column and diagram column, equal widths; stacks below 1024px |
| `panel--wide` | heading row, near full-width diagram, chips row (`data-show-on-last`) |
| `panel--stack panel--eval` | stepper: a strip photograph and stages, one highlighted per step (`data-stages`) |
| `panel--media panel--media-right/left` | three parallel rows beside a square photograph |
| `panel--collab` | next step, final call to action, people; photograph across the lower half |
| `panel--refs` | numbered references and the footer |
