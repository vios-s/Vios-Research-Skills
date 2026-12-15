# Lessons learned

These come from building one complete project page for a research proposal: a dark, bilingual, paged deck with fifteen panels and nine animated diagram modules, built by a lead agent with parallel subagents. Every lesson corresponds to one real piece of rework or one problem that nearly shipped. Each is written as a rule, followed by the failure it prevents.

## 1. Seven decisions to make before starting

Changing any of these midway means rework. Settle them in the first message (questions and defaults: `intake-and-brief.md`).

1. **Interaction model: long scrolling page or one page per gesture.** Failure prevented: the build switched from scrolling to a paged deck midway, and four chapters of the brief plus the whole skeleton had to be rewritten.
2. **Reference sites: two or three pages the user likes, and what exactly is liked about each** (for example, one site's "explain while you scroll" figures, another's large serif headings with very few words). Failure prevented: references that arrive late force fonts, image style and animation style to be redone.
3. **Readers and devices, and what phones get.** They set the depth of the copy and the phone strategy. On the source page the readers were domain scientists, not AI specialists, so every concept got an animation; they read on computers, so below 768px wide the paged deck falls back to normal scrolling with every diagram in its final state. Diagrams composed for a landscape screen do not fit a portrait one; making phones paged too means designing a second, portrait layout for every diagram, which roughly doubles the diagram work. Failure prevented: copy pitched at the wrong level, and a late request for a paged phone version that no diagram was designed for.
4. **Public or private, indexed or not.** Decides `noindex` versus SEO work, and which files may enter a public repository. Failure prevented: internal working files published, or SEO work wasted on a private link.
5. **Deployment location: the repository's final owner and domain.** Failure prevented: the repository was transferred to an organisation just before the first push, and every canonical URL written into the page had to be changed.
6. **What animations do under the system's "reduce motion" setting.** The default is to follow the system and go static. Failure prevented: if the animations are the core of the page, following the default silently removes the explanation; decide explicitly to keep motion on by default and provide a toggle. `prefers-reduced-motion` is often on without the reader ever choosing it: remote desktop sessions and many managed Windows machines report it, because browsers map an operating system with "animation effects" switched off (a common remote-session and performance setting) to reduced motion. A page whose content is motion therefore needs an explicit policy and a visible toggle, not a silent media query.
7. **Light theme, dark theme, or both, and which one a first visit shows.** Ask at intake, with the default of both themes on semantic tokens. Failure prevented: the source page and the first version of this skill's scaffold were dark only; adding a light theme afterwards meant touching every hard-coded colour, every image mask, every SVG fill in the favicon and placeholders, and the head script, and every image whose negative space was black needs a light partner. Build on semantic tokens from the first commit (`css/tokens.css` defines each token per theme; nothing else holds a colour value), even when only one theme ships, so a second theme is a token block, not a rewrite.

## 0. The most important rule: make complex science simple

A person who does not know the project can only understand it through this page, so being understood ranks above being complete. What worked (full method: `explaining-science-simply.md`):

- **Start from a question the reader already has, in their own field's words**, not from the method's name. Failure prevented: readers bounce off a first screen that names a technique they do not know.
- **One idea per screen**: a short heading and at most two sentences. Failure prevented: panels that say two things are read as saying nothing.
- **Draw rather than write**: every abstract statement gets a diagram that builds up one step at a time as the reader advances; each step adds one layer. Failure prevented: abstract nouns nobody can picture.
- **Use plots and views the readers use every day for the worked example**: show how the new system would reason on their familiar interfaces and curves, with a few short "notes" beside it. Failure prevented: an example in an unfamiliar visual language that the reader cannot connect to their own work.
- **Give a locating map**: a ladder or map showing where the new work sits relative to what readers already have, crediting existing achievements to their owners. Failure prevented: readers cannot tell what is new, and partners feel their work is dismissed.
- **Colours with fixed meaning**: one colour each for normal, failure, flagged for review and corrected, so state changes are visible at a glance. Failure prevented: the same colour meaning different things on different panels.
- **Every animation must answer "what is it explaining?"** Any that cannot gets labels or gets deleted. Failure prevented: decorative motion that newcomers try and fail to interpret.
- **Plain language first, the precise statement in small type**: the short sentence on top, the complete formal wording underneath in small type labelled "In full". Failure prevented: either experts miss the rigour or newcomers are stopped by it.
- **Honesty**: conditional voice (would, could) for work not yet done, "Illustration" on schematic figures, only numbers from the source document. Failure prevented: a proposal that reads as a claim of results.
- **The test: can a researcher from the neighbouring field retell this screen in one sentence after ten seconds?** Failure prevented: panels that only make sense to the author.

## 2. Content

- **One source, no added facts.** Use the source PDF as the only basis and only numbers that appear in it; conditional voice for unbuilt work; label schematic figures "Illustration"; state in the footer that the page is not an official page of the institutions involved. Failure prevented: invented or unverifiable claims on a public page with partners' names on it.
- **Write the copy budget as numbers.** Heading at most 12 English words or 22 Chinese characters and at most two lines; body at most two short sentences. Long sentences such as the research question become one short sentence plus an "In full" statement in small type. Failure prevented: without numbers, both languages drift long (the first draft was judged too wordy).
- **Words of position must agree with the figure.** After a ladder was flipped so that level 1 sat at the top, "the step above" in the copy pointed the wrong way. When a figure's direction changes, check every above, below, higher and next in the copy, in both languages. Failure prevented: text contradicting the diagram beside it.
- **Wording about partners.** Write "already in place at ..." to credit existing work to its owners; describe the new work as "the next step", never as the partner's shortcoming. Failure prevented: offending the people the page is meant to win over.

## 3. Visuals

- **Images on a dark page must be bright.** A black page does not call for dark images. The first batch of images was itself about 90 percent black and was then layered behind text at 22 to 45 percent opacity, so nobody could see what it showed. The fix: a bright subject with its own negative space in the page colour, shown at 100 percent opacity in its own area, never under text. On a light page the same rule reads the other way: negative space in the paper colour, a subject dark enough that dark text beside it keeps contrast. Failure prevented: expensive images that read as smudges.
- **Check brightness numerically**, for example the share of pixels brighter than 40/255, not only by looking at thumbnails. Failure prevented: underexposure that thumbnails hide.
- **Large serif headings with one accent-colour italic phrase**, and only one emphasised phrase per heading; in Chinese, no italics, colour only. Failure prevented: emphasis everywhere, which is emphasis nowhere; fake-italic CJK.
- **Text inside figures is at least 12px**, measured by script at the smallest target window size, not by eye. SVG text quietly shrinks when the figure scales. Failure prevented: illegible labels at 1280 x 720.
- **Never dim readable text with group opacity.** Fading the inactive stages of a stepper to 38 percent took their descriptions below 2:1 while the colour tokens all looked compliant. Step text down by colour (muted, faint) instead, keep the smallest text token at 4.5:1 or better on every surface it sits on, and measure contrast with every ancestor's opacity multiplied in (`dev/audit.js` does). Failure prevented: a palette that passes on paper and fails on the page.
- **Fix an overlap without shrinking the showpiece.** When the hero headline collided with the photograph, the first fixes made the photograph smaller until it no longer mattered. State the fix as measurable targets on both sides instead: clearance between any text and the nearest pixel that would drop its contrast below 4.5:1 (at least 24px) AND a minimum visible image area (the source page required at least 27 percent of the viewport for the hero photograph). Prefer a vertical rule (the image starts below the headline, `object-fit: cover`, cropped at the sides) over a horizontal one (the image squeezed into whatever width the text leaves), because headline length changes with language and screen width but the space below it stays large. `dev/hero-probe.js` measures both targets with any image. Failure prevented: an "overlap fixed" that quietly removed the picture the page was built around.
- **Animation areas fill their container.** Several modules' first versions used only about 40 percent of the available space, leaving photographs and curves too small to read. Ask for "container size, figure size" in every acceptance report. Failure prevented: tiny diagrams in large empty boxes.

## 4. Animation

- **Every animation answers "what is it explaining?"** The hero's ring of particles was first pure decoration and readers could not understand it; it became meaningful once four nodes (propose a hypothesis, experiment, verify, revise) were added and it circled the instrument in the photograph. Failure prevented: motion that confuses instead of explains.
- **Tell state changes with colour.** The failure panel was changed from "grey line plus a red cross" to "green healthy loop that turns red the instant it fails", which reads at a glance. Normal, failure and flagged use fixed colours across the page. Failure prevented: changes the reader has to work out.
- **Drive the parts of one object with one progress value.** If a line and the dot at its head each have their own timeline, the dot runs ahead and the line is drawn after it. Failure prevented: visibly broken sync.
- **One step, one state.** Each step's picture is determined by the step number alone, so forwards, backwards, jumps and rapid repeated flicks never get stuck halfway. Failure prevented: half-finished states after fast navigation.
- **Accept animation only in a visible browser.** When a window is hidden or covered, the browser gives it one or two frames per second and animations stall or stop midway. Static screenshots miss rhythm, sync and stuck transitions. Failure prevented: "verified" motion that was never actually seen.
- **Reduced motion is a complete version**: a static presentation of each final state, not the animated version with the animations switched off and holes left behind. Failure prevented: empty diagrams for readers who reduce motion.
- **Jumps land settled.** Hash deep links (`#<id>`) and `immediate` jumps from the rail or nav must set the final state directly, with no dependence on a tween finishing: a tween in a hidden or throttled tab may never finish. The scaffold's deck also settles any in-flight transition when the tab becomes visible again. Inactive panels need `opacity: 0` as well as `visibility: hidden`, because a child that sets its own `visibility: visible` (GSAP's `autoAlpha` does this) shows through a hidden parent. Failure prevented: a deep link that opens on a half-faded panel, or a diagram from another panel floating over the current one.
- **Clear only what a tween owns.** `gsap.set(el, { clearProps: 'all' })` removes the whole inline style, including custom properties and styles other code stored on the element. The deck cleared the outgoing panel with it, which deleted the hero's measured `--hero-h1-bottom`; after a jump away and back the photograph dropped to its fallback position (top 316px to 398px at 1440 x 900). The scaffold clears only `opacity,visibility,transform`. Failure prevented: one module silently undoing another's state.
- **A paged deck that prevents default on touch needs `allowClicks`.** Observer's touch handler calls `preventDefault` on touchmove, which can swallow the click of a tap that moved a pixel or two; `allowClicks: true` re-dispatches it on release when no native click arrived. Synthetic events in a desktop browser only approximate this, so tablets in deck mode need a real tap test on nav links and toggles. Observer's "no native click" window is 300 ms of real time, so a native click whose handler runs longer (a language switch of about half a second) gets a second, synthetic click that toggles straight back; the scaffold's `dropDuplicateClick` drops a synthetic click on the same control as a native click from the last 1.5 s. Failure prevented: buttons that work with a mouse and do nothing, or switch twice, on a tablet.

## 5. Acceptance

- **Test at least these window sizes**: 1280 x 720, 1440 x 900, 1536 x 864, 1920 x 1080, 2560 x 1440, plus a phone width. Only the first two were tested before launch; at 1920 wide the headline was found overlapping the photograph after going live, because the content column was centred while the photograph was pinned to the viewport's right edge. A layout that centres its content column but anchors an image to the viewport edge behaves differently above the container width: tie the image's position to the container or to measured text (the scaffold sets `--hero-h1-bottom` and `--hero-clear-x` from the rendered headline), and test 1536 x 864, 1920 x 1080 and 2560 x 1440, not only 1280 and 1440. Failure prevented: layout collisions on large monitors.
- **Look at both languages**: line counts and line breaks differ. Failure prevented: a heading that fits in one language and overflows in the other.
- **Write an automatic check script**: nothing overflows a panel, photographs do not overlap text, text size never goes below the floor. When review finds a problem the script missed, add it to the script. Failure prevented: the same class of bug returning after every edit.
- **Check the live address after launch**: the page, the other language, the PDF, fonts, images, sitemap, the 404 page's status code, plus title, description and canonical. Failure prevented: a site that works locally and breaks under the sub-path or the CDN.

## 6. Publishing and SEO

- **Use relative paths throughout**, so the site works under a sub-path (`<user>.github.io/<repository>/`). Failure prevented: broken assets on project sites.
- **Before the first push, confirm who owns the repository now and how Pages deploys**, then write canonical, `og:url` and the sitemap. A renamed or transferred repository still accepts pushes, and `git push` only prints "This repository moved" with the new address; `gh repo view <owner>/<repo> --json nameWithOwner,url` shows the real owner, and `gh api repos/<owner>/<repo>/pages` shows the build type (`workflow` for Actions, `legacy` for a branch) and the served URL. Failure prevented: rewriting every absolute URL after a transfer.
- **Keep internal working files out of the public repository** (brief, reference screenshots, tool configuration) with `.gitignore`. Failure prevented: publishing private planning material.
- **Search engines cannot read text drawn in SVG and canvas.** Put a text summary in the HTML for every animated panel; keep one `h1` and one `h2` per panel. Failure prevented: an unindexable page whose content lives only in drawings.
- **In structured data, only the real authors are authors**; partner institutions are not publisher or funder. Failure prevented: false attribution in machine-readable metadata.
- **Social share image: absolute URL, 1200 x 630.** Failure prevented: blank link previews.

## 7. Working with several agents

- **Write the brief and the interface contract first, then parallelise.** The brief held the content rules, the panel table, the copy budget, colour and font variables, every animation module's interface, plus a debug page that opens one module on its own. With these in place, nine animation modules could be built at the same time. Failure prevented: parallel work that does not fit together.
- **One file, one owner.** Problems in shared styles (for example, a split-column height collapsing) are reported by whoever finds them and fixed by the skeleton's owner, not patched locally by each agent. Failure prevented: conflicting patches to the same bug.
- **Reports carry measurements.** "Verified" is not enough; "container 536 x 592, ring 332px, smallest text 13px" is. Failure prevented: unverifiable claims of done.
- **An owner's self-test does not replace the lead's review.** In the review loop the reviewer's own look in a visible browser is the acceptance test. Agent self-reports that say "could not watch real motion" (or "verified by script only") are not failures to hide; they mark exactly the places the reviewer must look. Several agents honestly reported this, and the lead checked those panels in a visible browser at the end. Failure prevented: shipping motion nobody watched.
- **Read the review that arrives after the pull request opens.** An automated or outside review found six real defects in a scaffold that had passed its own checks (cleared custom properties, swallowed taps, low-contrast text, a deploy path that could not run, a scene left dimmed). Verify each finding yourself before acting on it: reproduce, fix, and measure before and after. Failure prevented: both ignoring a correct review and "fixing" an incorrect one.
- **A shared browser causes interference**: agents closed or navigated each other's tabs. Give each agent its own tab, and run the final visual review alone, after all edits are finished. Failure prevented: false failures and lost checks.
- **Forward every piece of user feedback verbatim to the owner**, with a testable acceptance criterion (for example "dot within 1.5px of the line end"). Failure prevented: feedback diluted in paraphrase and fixes that cannot be checked.

## 8. Opening checklist for the next page

Ask these in the first exchange:

- Who the page is for, what they know and do not know, which devices they use.
- Which document is the content source, and what must not appear.
- Scrolling or paged; what happens on phones (default: scrolling fallback below 768px; paged phones need a portrait layout for every diagram).
- Two or three reference sites and what is liked about each.
- Languages (one or two, which is the default).
- Tone and mood (the source page: dark, premium, amber accent).
- Light theme, dark theme, or both with a toggle, and which one a first visit shows (the scaffold: both, on semantic tokens).
- Public or not, indexed or not, which repository and domain it deploys to.
- Whether animations are on or off by default when the system asks for reduced motion.
- Where the page's single action button points (the source page: the proposal PDF).
