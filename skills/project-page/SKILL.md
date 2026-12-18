---
name: project-page
description: >-
  Use this skill when the user wants a web page that explains a research
  paper, proposal, grant, dataset or lab project to readers outside the
  field: a static, animated, bilingual page that builds the idea up one step
  at a time. Triggers include "build a project page", "make a landing page
  for our paper", "a website for this proposal", "turn this PDF into a web
  page", "explain our method on a page", "做一个 project page", "项目主页",
  "给论文做个主页". Covers intake, brief, a runnable scaffold, plain-language
  copy, diagram modules, imagery, review, SEO and GitHub Pages deployment.
  Do not use for slide decks, dashboards, full multi-page marketing sites,
  or writing the paper itself.
license: MIT
compatibility: Needs Python 3.8+ and a real browser for visual checks; gh CLI for GitHub Pages. Downloads GSAP and fonts with a bundled script.
metadata:
  category: "Review & Dissemination"
  version: "0.1.0"
  author: "VIOS Lab, University of Edinburgh"
---

# Project Page

Builds a research project page from scratch: one static page, usually a paged deck where each wheel flick or key press reveals one more step, that lets a reader who has never heard of the project understand what it does, why it matters and what to do next, in about three minutes. The skill ships a runnable bilingual scaffold (`templates/`), a brief template, and the lessons from a finished page, so the hard engineering (deck controller, motion policy, i18n, audit, deploy) is already solved and the effort goes into explaining the science.

The single most important rule: **the page exists to make a complex idea simple for someone outside the project.** Being understood comes before being complete. Read `references/explaining-science-simply.md` before writing any copy or designing any diagram.

## When to invoke this skill

- A paper, proposal, grant, thesis chapter or dataset needs a public or shareable web page.
- The user has a PDF or draft and wants it "as a website", "as a landing page", "as an explainer".
- An existing project page is too wordy, too dim, too static, or confusing to newcomers.
- Chinese triggers: "做一个 project page", "项目主页", "论文主页", "提案网页".

Do not invoke for:

- Slide decks or talks (a deck of slides is a different medium; use a slides tool).
- Dashboards, data apps or anything with live data.
- Full marketing sites with many pages, pricing, sign-up, blog.
- Writing or editing the paper itself (use `research-paper-writing`).

## Workflow

1. **Intake.** Settle the decisions that are expensive to change later, in the first exchange: readers and devices, the one source document, paged deck or scroll, two or three reference sites and what is liked about each, languages, tone, light theme, dark theme or both with a toggle (and which a first visit shows), public or private and indexed or not, final repository and domain, what happens under reduced motion, and the single call to action. Questions and defaults: `references/intake-and-brief.md`.
2. **Brief.** Write `docs/brief.md` from the template in the same file before any code: content rules, panel map with step counts, copy budget, visual tokens, imagery table, viz module contract, definition of done. Get the user to confirm the panel map. Everyone (you and any subagent) builds from this file.
3. **Scaffold.** Copy `templates/` into the new repository, run `python tools/fetch-deps.py`, serve the folder, and confirm the starter boots in deck mode with no console errors. Replace the `{{PLACEHOLDERS}}`. Setup and conventions: `templates/STARTER.md`; dependencies and licences: `references/dependencies.md`.
4. **Panels and copy.** One idea per panel. For each panel write the heading (at most 12 words, one accent phrase), at most two short sentences of body, and a plain text summary of its diagram. Apply the techniques and the before/after examples in `references/explaining-science-simply.md`. Write English and Chinese together; check both against the copy budget in `references/visual-system.md`.
5. **Diagram modules.** For every abstract claim, a module in `js/viz/<name>.js` that builds up one step at a time and answers "what does this explain?". Follow the contract, `render(step)` rule and harness in `references/deck-and-viz-contract.md`, and the motion rules in `references/motion.md`. Start from `templates/js/viz/example-steps.js`.
6. **Imagery.** Every panel carries a visual: a diagram or a photograph shown at full strength in its own area. Brief the image model, then check exposure numerically: `references/image-generation.md`.
7. **Review loop.** Run `dev/audit.js` (it runs `dev/photo-probe.js` for text over photographs) and `dev/hero-probe.js` in both languages and both themes, with real images in every photo slot, at every viewport in the matrix, step every panel forwards, backwards and by jumps, and watch every animation in a visible browser window: `references/qa-checklist.md`. With subagents, follow `references/orchestration.md`.
8. **SEO.** Decide indexing, then metadata, hreflang, JSON-LD with only real authors, crawlable text for every diagram, sitemap, social card: `references/seo-and-deploy.md`.
9. **Deploy.** Confirm who owns the repository and which Pages mode it uses before writing canonical URLs, then push and deploy with the bundled Actions workflow.
10. **Live check.** Re-run the checks on the live URL: page, other language, PDF, fonts, images, sitemap, 404 status, title, description, canonical.

## Non-negotiable principles

1. **Simple before complete.** Start from a question the reader already has; one idea per panel; show, do not tell; plain words first, the formal statement in small type under "In full".
2. **One source, no invented facts.** Use only claims and numbers that appear in the source document. Conditional voice ("would", "could") for work not yet done. Schematic figures carry an "Illustration" label. No made-up results, endorsements, logos or quotes.
3. **Every animation explains something.** If you cannot say what a motion explains, label it until you can, or cut it.
4. **Colour has fixed meaning.** Normal, failure, flagged and corrected each get one colour (`--ok`, `--danger`, `--flag`, `--fix`) used the same way on every panel, always paired with a label or shape.
5. **State is a function of the step.** Every step of every panel is a complete composition reachable from any other step; rapid flicks never leave half-finished states.
6. **Measured, not eyeballed.** Text fit, minimum 12px text (SVG included), photo-over-text and mount sizes are checked by script at every viewport; agents report numbers, not "verified".
7. **Verify motion in a visible browser.** Hidden or occluded windows throttle animation to a frame or two per second; static screenshots miss timing, sync and stuck transitions.
8. **Credit what exists.** Name what collaborators and prior work already do as "in place"; present the new work as the next step, never as their deficit.

## Anti-patterns

- **Writing the page from the abstract downwards.** The abstract is written for experts; a project page starts from the reader's question, not from the method's name.
- **Shrinking type to fit long copy.** The fix is fewer words. The budget is a number in the brief, not a feeling.
- **Dim photographs behind text.** A dark page does not need dark images; images at 20 to 45 percent opacity under text become unreadable smudges. Bright subject, own area, opacity 1.
- **Defaulting to a dark page without asking.** Dark is a choice, not a default: ask at intake, build on semantic tokens from the first commit, and ship both themes unless the brief says otherwise. Retrofitting a second theme touches every hard-coded colour, mask, SVG fill and image.
- **Decorative particles and loops.** A pretty field of dots that explains nothing confuses newcomers; tie it to labelled stages or remove it.
- **Separate timelines for parts of one object.** A line and the dot at its head animated separately drift apart; drive both from one progress value.
- **Changing a diagram's direction without re-reading the copy.** "Above", "below", "next", "higher" in the text silently invert.
- **Testing only at 1280 and 1440 wide.** Layouts that centre content but bleed images to the viewport edge collide at 1920 and 2560.
- **Following reduced motion blindly when motion is the content.** Decide it explicitly: here, motion is on by default with a visible toggle and a complete static version.
- **Letting several agents share one browser tab or one file.** They close each other's tabs and overwrite each other's fixes.
- **Writing canonical URLs before the repository's final owner is known.** A transfer before the first push means rewriting every absolute URL.

## Bundled files

| Path | What it is |
|---|---|
| `references/intake-and-brief.md` | Intake questions with defaults, and a fill-in brief template |
| `references/explaining-science-simply.md` | The core principle: techniques, rewrite table, ten-second test |
| `references/visual-system.md` | Tokens for both themes with contrast ratios, Latin and CJK typography, imagery rules, copy budget |
| `references/deck-and-viz-contract.md` | Deck interaction model, viz module contract, authoring rules, harness |
| `references/motion.md` | Animation principles, reduced motion policy, visible-browser verification |
| `references/image-generation.md` | Briefing an image model, exposure checks, placement |
| `references/orchestration.md` | Lead and subagents: brief first, file ownership, measured reports |
| `references/qa-checklist.md` | Viewport matrix, languages, audit script, live checks |
| `references/seo-and-deploy.md` | Indexing, metadata, JSON-LD, crawlable text, GitHub Pages |
| `references/dependencies.md` | Every dependency, version, licence and source |
| `references/lessons-learned.md` | Every lesson from the finished page, as rule plus the failure it prevents |
| `templates/` | Runnable starter: deck, i18n, motion toggle, eight panel layouts, example viz, harness, audit, fetch script, CJK subset, workflow (start at `templates/STARTER.md`) |
| `third_party/landing-page-design/` | Upstream visual-system skill (MIT), vendored unmodified as `UPSTREAM_SKILL.md` with its licence and notice |

## See also

- `research-paper-writing`: the paper the page summarises; keep claims identical.
- `project-idea-pitch`: shaping the one-paragraph pitch that becomes the hero and the question panel.
- `research-question-framing`: the precise statement that goes under "In full".
- `pre-submission-review`: run before publishing a page about unpublished work.
