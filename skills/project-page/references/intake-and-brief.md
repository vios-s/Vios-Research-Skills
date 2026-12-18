# Intake and brief

Every item in Part 1 caused a rewrite when it was decided late on the page this skill was distilled from. Settle them in the first exchange, write the answers into the brief (Part 2), and get the user to confirm the panel map before any code exists.

## Part 1: intake questions

Ask these together, with a proposed default for each, so the user can answer "defaults are fine except 3 and 7".

| # | Question | Why it is expensive later | Default if the user has no view |
|---|---|---|---|
| 1 | Who reads the page, what do they already know, what do they not know, and on which devices? | Sets the depth of every sentence, how many concepts need a diagram, and the phone strategy. | Researchers from a neighbouring field, on a laptop; phones get a scrolling version. |
| 2 | Which document is the single source of facts? What must not appear (unpublished numbers, partner names, internal plans)? | Every claim and number is checked against it. Facts added later need a second review. | The PDF the user supplied; nothing outside it. |
| 3 | Paged deck (one gesture = one step) or long scrolling page? What happens on phones? | Changing midway rewrote the brief's interaction chapters and the whole skeleton once. Diagrams composed for a landscape screen do not fit a portrait one, so every diagram also needs a phone layout per step inside a fixed-height box; plan for it from the start. | Paged deck on desktop and tablet; below 768px wide or 560px tall, flow: normal scrolling, each diagram at a fixed height with its step captions as a horizontal swipe strip under it, so one phone screen shows what one desktop screen shows. |
| 4 | Two or three reference sites, and what exactly is liked about each? | Typography, imagery style and animation style follow from them; late references mean redoing all three. | None: propose a visual direction of your own for this page (question 6) and show it. |
| 5 | Languages, and which is the default? | Every string, every label inside diagrams, line breaks and a CJK font subset. | English default with a Simplified Chinese toggle, `?lang=zh`. |
| 6 | Visual direction: tone, palette, typefaces, how the accent phrase in a heading is marked. | Tokens, fonts, imagery briefs and motion character all follow from it, and pages that skip it come out looking like the scaffold and like each other. | Propose one direction made for this subject (a two or three word name, palette, typefaces, heading accent, shape) and get a yes before any panel is built. Never the scaffold's own look. See `visual-system.md`. |
| 6b | Light theme, dark theme, or both with a toggle? If both, which one does a first visit show? | Every colour, mask, SVG fill and image depends on it. Adding a second theme later means touching every hard-coded colour, every mask and SVG fill, and regenerating every bleeding image with new negative space. | Both themes with a toggle in the nav, built on semantic tokens; the first visit shows light (`data-theme-default="light"`), dark is the reader's option, and the social card is light. |
| 7 | Public or private? Indexed by search engines? | Decides `robots`, sitemap, structured data, and which files may sit in a public repository. | Public and indexed; internal working files excluded by `.gitignore`. |
| 8 | Final repository owner and domain? Will the repository be transferred to an organisation? | Canonical URL, `og:url`, hreflang, sitemap and JSON-LD all hold absolute URLs. | Ask; do not guess. Before the first push, verify with `gh repo view` and `gh api repos/<owner>/<repo>/pages` (`seo-and-deploy.md`), then write absolute URLs. |
| 9 | Are animations on by default, and what happens when the operating system asks for reduced motion? | If motion carries the explanation, the usual "follow the OS" default removes the explanation. The setting is often on without the reader choosing it (remote desktop sessions, managed Windows machines). | Motion on by default with nothing to opt into, a visible toggle in the nav (highlighted when the OS asks for reduced motion), `?rm=1`, and a complete static version. |
| 10 | What is the one action the page asks for, and where does it point? | The single primary button appears in the nav, hero and closing panel. | Read the full document (PDF), opening in a new tab. |
| 11 | Names, affiliations and roles exactly as they should appear; any logos permitted, and where is each official file? | Wrong credit is the most damaging error on a collaboration page. A logo taken from a search result is often a watermarked preview or sits on an opaque box. | Names in text only. Logos only when permitted: the official file, transparent background, no watermark, unmodified; a light plate behind it in the dark theme (`visual-system.md`). |
| 12 | Deadline and who reviews before publishing? | Determines whether subagents are worth their coordination cost. | One reviewer, the user, before the first public push. |

## Part 2: brief template

Save as `docs/brief.md` in the new project (the scaffold's `.gitignore` keeps `docs/` out of the public repository). Fill every angle-bracket field. Delete nothing: write "none" where a section does not apply.

```markdown
# Project page brief: "<title>"

This file is the single source of truth for everyone building the page. Read it fully before writing code.
References in this repository:
- `docs/reference/<source>.pdf` (or .txt): the factual source for all copy
- `docs/reference/<screenshots>/`: views the audience already uses, if a worked example will imitate them
- `assets/<document>.pdf`: the file the call to action opens

## 1. What this page is
<One paragraph: what the work is, in plain words.>
- Author(s): <names and affiliations exactly as they should appear>
- Readers: <who, what they know, what they do not know, devices>
- Goal: in <three> minutes a reader <understands X, sees Y, wants to Z>. The one action: <action>.
- Feel: <e.g. calm, cinematic, scientific>. Animation carries the explanation; it is never decoration only.
- Themes: <light and dark with a toggle | light only | dark only>; first visit shows <light (the default) | dark | auto (follows the operating system)>; social card rendered in <theme>. A single theme means: remove both theme toggles from `index.html`, set `data-theme-default` to that theme and add `data-theme-lock` to `<html>` (index.html and 404.html), so neither `?theme=` nor a choice stored by another site on the same origin can switch it.

## 2. Content rules (non-negotiable)
1. The source document is the only source of facts. Keep its conditional voice for unbuilt work.
2. Never invent facts. The only numbers allowed: <list every number, with where it appears in the source>.
3. Any figure using example data carries a visible "Illustration" label. No outcome numbers that are not in the source.
4. Credit: <what partners already do, phrased as "in place">; the new work is "the next step".
5. Guardrails that must be visible: <e.g. who controls what, what starts offline, what needs approval>.
6. Logos: <none / permitted list, with the source of each official file>. Transparent background, no watermark, unmodified; light plate in the dark theme, never recoloured.
7. No fine print: no source, run or commit line under a figure and no disclaimer in the footer, unless listed here: <none>. The footer names the page and its institution, nothing more.
8. Spelling: <British / American English>. No filler ("revolutionise", "cutting edge", "harness the power"), no exclamation marks, sentence case headings. Plain names for plain things ("Authors and affiliations").
9. Copy pass: every string gets a humanizer pass in English and in Chinese before review. Chinese is written from the meaning, not translated word for word ("作者与单位", not "X 背后的人").
10. Copy budget: heading <= 12 English words or 22 Chinese characters, <= 2 lines at 1280px; body <= two short sentences; step caption = title <= 6 words + <= 2 sentences. Longer source sentences are cut, never set smaller. Long formal statements go under an "In full" label in small type.
11. Languages: <default>, toggle to <other>, `?lang=` parameter, choice stored.
12. Indexing: <index, follow | noindex>; canonical URL <absolute URL, only once the owner is final>.

## 2b. Interaction model
<Paged deck | scrolling page>. One wheel flick / key / swipe = one step; the last step of a panel turns to the next panel; going back reverses. Progress rail, hash deep links (`#<panel id>`), step indicator `2 / 6`, first-panel hint. Motion on by default. Flow mode below 768 x 560: each diagram at one fixed height (at most `max(300px, min(460px, 56svh))`), starting at step 0, with its step captions as one horizontal swipe strip under it (dots, previous / next); the strip drives the same steps as the deck. Target at 390 x 844: heading, figure and the current caption on one screen.

### Panel map (ids fixed, in this order)
| # | id | Content | Layout | Viz module | Steps |
|---|---|---|---|---|---|
| 1 | `top` | Hero | hero + photograph | none | 1 |
| 2 | `<id>` | <the reader's question> | centre + "In full" | none | 1 |
| 3 | `<id>` | <first idea> | split | `<module>` | <n> |
| ... | | | | | |
| n | `references` | References + footer | references | none | 1 |

## 3. Storyboard
One subsection per panel: eyebrow, heading (with the accent phrase marked), body, the diagram's steps with each step's caption (title + one or two sentences), the text summary for crawlers and screen readers, and the "Illustration" label where needed.

## 4. Visual system
**This page has its own identity. It must not look like the scaffold's default (warm paper, amber accent, Newsreader serif italics, pill buttons) or like earlier pages built from it.**
- Direction: "<two or three word name>": <one sentence on the feel and why it suits this subject>.
- Palette, light and dark: `--bg`, `--surface-1/2/3`, `--stroke-1/2`, `--text`, `--text-muted`, `--text-faint`, `--accent`, the four state colours, `--hue-a/b/c`, each with its contrast ratio (text 4.5:1 on every surface it sits on, graphics 3:1; dimming by colour, never by group opacity on text).
- Type: display <face, weights>, body <face>, mono <face>, Chinese headings <face, subset>. Fonts added to `tools/fetch-deps.py` with a pinned source and SHA-256.
- Heading accent: <how the one accent phrase is marked, e.g. a highlighter band behind upright text; italic or not>.
- Shape: <radii, rules, shadows, button and chip form>.
- Shared diagram vocabulary for all module authors: <cards, nodes, arrows, numbers, glyphs>.
Base method: `third_party/landing-page-design/UPSTREAM_SKILL.md` Part B, with the overrides in the project-page skill's `references/visual-system.md`. All colours are semantic tokens in `css/tokens.css`; nothing else holds a colour value. Easing curve and any project-specific exception: <...>.

## 4b. Imagery
| File (`assets/img/`) | Size | Panel and placement | Themes | Prompt summary |
|---|---|---|---|---|
| `hero.webp` | 2400 x 1350 | `top`: shown below the headline, right half; subject right of centre in the upper two thirds; record its region for `data-subject` | pair: `hero-light.webp` in `data-src-light` | <...> |
| `og.png` | 1200 x 630 | social card | <default theme> | <...> |
All photographs are illustrations unless stated; alt text starts with "Illustration:".

## 5. Tech and file layout
Static site, no build step, relative URLs everywhere. Layout as in the scaffold (`index.html`, `css/`, `js/deck.js`, `js/i18n.js`, `js/strings/`, `js/viz/<name>.js`, `css/viz/<name>.css`, `vendor/`, `assets/`, `dev/harness.html`, `dev/audit.js`, `tools/`). Local server: <command and port>.

## 6. Viz module contract
As in `references/deck-and-viz-contract.md` of the project-page skill, flow mode included: the figure keeps one height at every step and in both languages inside the box `max(300px, min(460px, 56svh))`, the module starts at step 0, and `ol.viz-steps` is the last child of the mount, unstyled by the module. List per module: name, owner, panel, steps, what it explains in one sentence, and its phone layout per step.

## 7. Definition of done
- Fits and looks intentional at 1280x720, 1440x900, 1536x864, 1920x1080, 2560x1440 in deck mode and 390x844 in flow mode, in both languages and both themes; `dev/audit.js` reports no OVER, PHOTO-TEXT, MIN-TEXT or CONTRAST failure.
- The page does not look like the scaffold: palette, typefaces and heading accent are the ones in section 4.
- Forwards, backwards, jumps and rapid flicks: no stuck states, no console errors. On a phone: every strip swiped forwards, backwards and by dot jumps, figure height constant.
- Reduced motion checked; every animation watched in a visible browser window.
- Every string exists in both languages and has had its humanizer pass; nothing violates section 2.
- Report: files written, what was verified and how (with numbers), what is still rough.
```

## Part 3: before building

- Read the source document end to end and list every number and every claim you intend to use, with its location. That list goes into section 2 of the brief.
- Write the ten-second retell for every panel (see `explaining-science-simply.md`). If a panel cannot be retold in one sentence, split it or cut it before designing it.
- Show the user the panel map and the storyboard headings, nothing else, and get a yes.
