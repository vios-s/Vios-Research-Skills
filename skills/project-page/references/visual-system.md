# Visual system

Every page gets its own visual direction, chosen before any panel is built (next section). The scaffold's `css/tokens.css` holds one worked-out set of values as a starting point; replace them there, never inline. The method underneath is Part B of the vendored `landing-page-design` skill (`third_party/landing-page-design/UPSTREAM_SKILL.md`): type scale, named text styles, spacing tokens, radius, flat backgrounds, borders, motion curve, floating nav, states, the 390px check. The overrides below are deliberate for research pages.

## Choose a visual direction first

Pages built straight from the scaffold all look alike: the same warm paper, amber accent and serif italics. So the look is a decision made for each page, in the brief, before the first panel:

1. **Name it** in two or three words that come from the subject, and say why in one sentence. The second page built with this skill, a tool that plans medical studies, used "clinical ink": cool and precise, like a well-set medical record sheet.
2. **Palette** for both themes: page, three surfaces, two strokes, three text levels, one accent, the four state colours, three hues for parallel things. Tune each until text reaches 4.5:1 on every surface it sits on and graphics 3:1, and record the table with ratios in the brief. Generated photographs are matched to the two `--bg` values, so fix those first.
3. **Typefaces**: display, body, mono, and the Chinese heading face (as a woff2 subset). Add them to `tools/fetch-deps.py` with a pinned source and SHA-256 and to `tools/build-cjk-subset.py`; remove the faces the page no longer uses.
4. **Heading accent**: how the one accent phrase in a heading is marked. The scaffold uses an italic serif in the accent colour. "Clinical ink" used upright grotesque type with a marker-yellow highlighter band behind the phrase and no italics anywhere. An underline, a weight step or a second colour are other options. One treatment per page, used the same way on every heading.
5. **Shape**: radii (the scaffold's pills against small 4 to 6px corners), rules, shadows, button and chip form.
6. **Diagram vocabulary** shared by all module authors: how cards, nodes, arrows and changing numbers are drawn.

Then apply it in `css/tokens.css` and look at the hero and one diagram panel in both themes before building the rest. Check: put a screenshot beside the scaffold's and beside the last page built with this skill. If a stranger would say they are the same site, the direction is not done.

What does not change from page to page: semantic tokens only, both themes, the contrast floors, the fixed meaning of the four state colours, the copy budget, and the panel layouts.

## Overrides of the upstream skill

| Upstream rule (Part B) | Project page rule | Why |
|---|---|---|
| One typeface per site; never italic | A display face, a body and UI face and a mono for labels and data, chosen per page; one accent phrase per heading, marked the way the page's direction says (the scaffold: editorial serif with an italic accent) | The accent marks the one phrase that carries the meaning; the faces carry the page's identity |
| Follow `prefers-reduced-motion` | Motion on by default, explicit toggle, `?rm=1`, complete static version (see `motion.md`) | The animations carry the explanation |
| Landing page sections (pricing, testimonials, FAQ, sign-up) | Left out | A project page has one action and no conversion funnel |
| Proof signal under the hero CTA | A byline: authors and affiliations | Credit is the proof |

Everything else in Part B applies as written.

## Tokens

The values in this section are the scaffold's starting point, shown as an example of a complete, measured set. A new page keeps the token names and replaces the values.

### Colour: two themes on semantic tokens

The page ships a light and a dark theme. A first visit shows light (`data-theme-default="light"` on `<html>` in `index.html` and `404.html`); dark is the reader's option through the nav toggle, and both must pass every check. Every colour in CSS, markup, SVG and viz JavaScript is a semantic token (`var(--text)`, `var(--ok)`, ...); `css/tokens.css` defines each token twice, under `:root, [data-theme="dark"]` and under `[data-theme="light"]`, each with its own `color-scheme`. Nothing else in the scaffold holds a colour value. The exceptions are files that cannot read the page's tokens (the favicon and placeholder SVGs, which declare their own small palettes) and two literals that must exist before CSS loads (the inline head script's `theme-color` values, kept in step with `--bg`). Mask gradients use `var(--mask)`, which is mask alpha, not a colour, so masked edges become transparent and meet the page background of either theme.

All flat. Ratios are WCAG contrast against `--bg`, then against `--surface-3` (the darkest surface in light, the lightest in dark).

| Token | Dark | Ratio | Light | Ratio | Use |
|---|---|---|---|---|---|
| `--bg` | `#000000` | | `#F7F4EE` | | page |
| `--surface-1/2/3` | `#131209`, `#181818`, `#1F1F1F` | | `#F0ECE4`, `#EAE5DB`, `#E4DFD4` | | raised surfaces, hovers |
| `--stroke-1/2` | `#272727`, `#313131` | 1.61 (stroke-2) | `#DDD7CB`, `#C8C1B3` | 1.63 (stroke-2) | 1px rules and borders, decorative only |
| `--text` | `#F4F2EC` | 18.76, 14.72 | `#1A1814` | 16.15, 13.34 | body and headings |
| `--text-muted` | `#9B9B9B` | 7.56, 5.93 | `#4A463F` | 8.54, 7.06 | second text level |
| `--text-faint` | `#868686` | 5.77, 4.53 | `#5F5A52` | 6.23, 5.15 | third text level |
| `--mark-faint` | `#6B6B6B` | 3.94, 3.09 | `#807B71` | 3.83, 3.17 | non-text marks only (past rail ticks, chip dots), never text |
| `--accent` | `#F5B860` | 11.91, 9.35 | `#8A5000` | 5.93, 4.90 | the single accent: primary button, active states, travelling pulse, italic accent phrase |
| `--on-accent` | `#000000` | 11.91 on accent | `#FFFFFF` | 6.51 on accent | text on an accent fill (primary button, selection) |
| `--hue-a/b/c` | `#F5B860`, `#5FD4C2`, `#A79CFF` | 11.91, 11.68, 8.84 | `#8A5000`, `#0B6A5F`, `#4F40B8` | 5.93, 5.90, 6.94 | parallel things (three agents, three groups, three branches) |
| `--ok` | `#8FE3A1` | 13.67, 10.73 | `#276B32` | 5.91, 4.88 | normal, healthy, verified |
| `--danger` | `#FF6A55` | 7.44, 5.84 | `#B3261E` | 5.95, 4.92 | failure, refuted |
| `--flag` | `#F5B860` | 11.91, 9.35 | `#8A5000` | 5.93, 4.90 | flagged for review |
| `--fix` | `#5FD4C2` | 11.68, 9.17 | `#0B6A5F` | 5.90, 4.88 | corrected |
| `--title-from/to` | `#FFFFFF`, `#9B9B9B` | 21, 7.56 | `#1A1814`, `#4A463F` | 16.15, 8.54 | hero title gradient stops |

Translucent helpers (`--text-dim`, `--accent-dim`, `--accent-soft`, `--accent-line`, `--accent-shade`, `--bg-translucent`, `--bg-veil`) are defined per theme too; `--accent-dim` and `--text-dim` mark words not yet lit in a typing effect and are exempt from the contrast rule only while the effect runs.

The light palette is designed, not inverted: a warm paper background instead of white (less glare beside photographs), near-black warm text, and accent and state colours darkened until each passes 4.5:1 as text on every surface, so one hue serves as text, line and fill. The dark amber `#F5B860` becomes a burnt amber `#8A5000` in light; teal, violet, green and red follow the same rule.

Every text use reaches 4.5:1 on its own surface (3:1 at 24px and up), in both themes; state colours reach 4.5:1 as text and 3:1 as graphics. De-emphasise by colour (muted, faint), never by group opacity on readable text: `dev/audit.js` multiplies ancestor opacity in and reports `CONTRAST FAIL`.

The four state colours have a fixed meaning on every panel (see `explaining-science-simply.md`, technique 6). Colour is never the only carrier of meaning: pair it with a label or a shape. No gradients on sections or cards; soft glows are allowed inside diagrams and as an image mask.

Spacing: 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96 px (`--space-25` to `--space-900`), nothing else. Radius: Tailwind steps. Motion: `--ease: cubic-bezier(0.22, 1, 0.36, 1)`; in GSAP use `expo.out` or `power3.out`, which match it closely (CustomEase is not used).

Layout: content column `--container` 1200px (1360 above 1800px wide, 1700 at 2560x1440 where the root font also steps up by a quarter), wide diagrams `--container-wide`, body measure 680px, heading measure 880px, hero heading up to 960px.

## Typography

The faces below are the scaffold's. The rules (roles, sizes, weights, the Chinese constraints) hold for whichever faces the page's direction names.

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

### Copy rules

- **Humanizer pass, both languages, before anyone reviews the copy.** English with the `humanizer` skill; Chinese with `humanizer-zh`, or with `humanizer` plus a read-through by hand where that skill is not installed. It removes the staged openers, forced triads, not-X-but-Y contrasts and sales words that mark text as machine-written.
- **Chinese is written in Chinese.** Start from what the string has to say, not from the English sentence. Test: read the Chinese alone, aloud. If it only makes sense with the English beside it, rewrite it. Example from the second page: the heading over the author list was first a literal "the people behind X" ("X 背后的人"); it became "作者与单位".
- **Plain names for plain things.** A list of authors is "Authors and affiliations", references are "References". Save the wording effort for the panels that explain the idea.
- **No fine print.** No source, run or commit line under a figure, no "layout simplified" note, no disclaimer in the footer, unless the brief lists one. The footer names the page and its institution.

Words of position must match the diagram: when a diagram changes direction (a ladder flipped so level 1 is at the top), search the copy in both languages for "above", "below", "higher", "next", "before", "after", "上", "下", "之上", "下一步" and fix each.

## Imagery rules

- **Every panel carries a visual**: a diagram module or a photograph.
- **No text on unmasked photo pixels.** Text, the nav and the rail's panel name never sit on photo pixels at full strength: a photo frame that shares its area with text carries `data-clear-text` (the photo stays transparent over the text and 24px around it, measured by `js/main.js`), and the nav and rail sit on `--bg-translucent`, opaque enough that faint text keeps 4.5:1 over any pixel.
- **Photographs at full strength in their own area**: opacity 1, beside or below the text (the hero's photograph starts below the headline). Text may meet a photograph only on negative space that keeps the text at 4.5:1, measured by `dev/hero-probe.js`. At most a soft edge mask into the page background. Never a photograph at 20 to 45 percent opacity behind text.
- **Images in two themes.** An image whose edges bleed into the page through a mask must bring negative space in the page colour of the theme it is shown in: black negative space on the dark theme, paper-coloured negative space on the light theme. A bleeding image made for one theme shows a hard dark or light rectangle in the other. Choose per image:
  - one image per theme: the dark version in `data-src-dark`, the light version in `data-src-light`, no `src` in the markup (the head script picks the file, `js/theme.js` swaps it on every theme change; the scaffold's placeholders do this; see `image-generation.md`);
  - or a framed image: no edge mask, a `--radius` corner and a 1px `--stroke-1` border, so the image reads as an object on either background; a framed crop also works when only one image exists.
  On the dark theme the subject is bright on black. On the light theme it sits on a light ground with mid to dark tones, so it still reads as the subject while the dark text beside it keeps contrast against the ground. Check exposure numerically (`image-generation.md`).
- **Social card**: `assets/img/og.png` is one fixed image (crawlers do not run the theme script). Render it in the default theme of the page (light, unless the brief says otherwise), because that is what most first visitors see.
- **Institution logos** appear only with permission, and as their owners publish them:
  - the official file (SVG where one exists), taken from the institution's own site or brand page, unmodified; record the source of each file in the brief;
  - transparent background: check by placing it on both page colours, since a PNG with an opaque white box shows as a rectangle on the paper colour too;
  - no watermark: search results often return a preview with a stock-site watermark;
  - never recoloured, inverted or redrawn for the dark theme. If the owner publishes no reversed version, the dark theme puts a light plate behind the logo: `--logo-plate` in `css/tokens.css` and the `.logos` block in `css/base.css` (plate padding a quarter of the logo height as clear space; `--logo-k` on a link scales one logo so a wide lock-up and a compact mark look equally weighted);
  - alt text is the institution's name; each logo links to the institution.
- **Tie images to the content, not the viewport edge.** With a centred content column, an image anchored to the viewport edge drifts towards the text above the container width (1920, 2560). Position it from the container or from measured text: the scaffold's hero sets `--hero-h1-bottom` and `--hero-clear-x` from the rendered headline (`initHeroMeasure()` in `js/main.js`), starts the photograph below the headline at half the content width, and keeps the text under the headline in the left 46 percent.
- **Overlap fixes keep the showpiece.** Write the target on both sides: no pixel within 24px of any text that would drop that text below 4.5:1 against its own colour (both themes) AND a minimum visible image area (the source hero: at least 27 percent of the viewport). Prefer a vertical rule (image below the headline, `object-fit: cover`, cropped at the sides) over shrinking the image into the space beside the text. `dev/hero-probe.js` measures both with any image; mark the part of the picture that must stay in view with `data-subject` on the `img`.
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
