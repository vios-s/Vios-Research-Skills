# Explaining complex science simply

A reader who does not know the project has only this page to understand it. Nobody is in the room to answer questions, the reader gives the page a few seconds per screen, and they will not open the PDF unless the page has already made sense. So **being understood comes before being complete**. Everything the project does not need to say to be understood can live in the PDF.

This file is the working method. Apply it while writing the brief's storyboard, again while writing copy, and once more in review.

## The ten techniques

### 1. Start from a question the reader already has, in their own terms

Open with a situation from the reader's daily work, phrased the way they would phrase it, not with the method's name. A clinician does not ask "how does the model calibrate its posterior?"; they ask "can I trust this prediction for my patient?". A lab scientist does not ask "how is provenance tracked?"; they ask "a run failed, what should I try next?". The method appears later, as an answer.

How to find it: ask "what problem in the reader's week does this work touch?" and write that problem as a question of at most twelve words. Put it on its own panel, large, with the formal research question under it in small type.

### 2. One idea per panel; one short heading; at most two short sentences

Each panel makes exactly one point. The heading states the point in at most twelve words (22 Chinese characters), with one accent phrase marking the word that carries the meaning. The body adds at most two short sentences. If you need a third sentence, you have two panels.

Panels that try to say two things get read as saying neither.

### 3. Show, do not tell: every abstract claim gets a diagram that builds up step by step

Any sentence with an abstract noun ("closed loop", "provenance", "hierarchy", "uncertainty") gets a diagram. The diagram does not appear complete: the reader advances one step at a time, and each step adds exactly one layer, with a caption of a short title and one or two sentences. By the last step the full picture is there, and the reader watched it being assembled, which is what makes it understandable.

Cumulative is the default: earlier layers stay visible while new ones arrive.

### 4. A worked example on the views the audience already uses

Abstract explanation convinces nobody on its own. Pick one concrete case and replay it on the plots, tables or interfaces the readers use every day (their kind of curve, their kind of tree view, their kind of record), recreated in the page's visual style. Beside it, a narrow rail of short notes shows the new system's reasoning, one note per step ("Gap: these two factors vary together", "Prediction logged before the result").

The reader recognises their own tools and sees exactly what the new work adds to them. Label the whole figure "Illustration" and keep data schematic unless the numbers are in the source.

### 5. A ladder or map that locates the new work relative to what readers already have

Readers need to know where the work sits. Draw a ladder (levels of capability), a map (regions of a space) or a timeline, place what already exists on it, credited to whoever built it, and mark the new work as the next rung. Phrase existing work as "in place" and the new work as "the next step", never as a fix for someone's shortcoming.

Add one line of fine print if the ladder is your own sketch ("an explanatory sketch, not a formal standard").

### 6. Colour with fixed meaning; state changes that read at a glance

Assign one colour to each state and keep it for the whole page:

| State | Token | Example use |
|---|---|---|
| Normal, healthy, verified | `--ok` | a trace while the process works |
| Failure, refuted | `--danger` | the same trace from the instant it fails |
| Flagged for review | `--flag` | a dashed ring around a doubtful point |
| Corrected | `--fix` | the corrected path continuing after review |

Then make state changes visible as changes of colour on the same object: a trace that is green while healthy and turns red at the exact instant of failure explains "failure" faster than a grey line with a red cross beside it. Always pair colour with a label or shape, for colour-blind readers.

`templates/js/viz/example-steps.js` implements exactly this pattern.

### 7. Every animation must answer "what does this explain?"

Before building a motion, write one sentence: "This animation shows that ...". If you cannot finish the sentence, the motion is decoration. Either add labels until it explains something (a decorative particle ring became meaningful once four labelled stages, hypothesis, experiment, check, revision, sat on it and it circled the instrument in the photograph), or cut it.

### 8. Plain words over jargon; define a term by showing it; keep the formal statement in small type

Use the reader's words. When a technical term is unavoidable, introduce it by showing it: the diagram step that first draws the "verifier" is where the word "verifier" first appears, next to the thing it names. Never define a term in a glossary the reader has to scroll to.

Keep the precise wording available without making everyone read it: the plain sentence sits in large type, and directly under it, in small muted type with the label **In full**, the formal statement exactly as in the source. Experts find their rigour; newcomers are not stopped.

### 9. Honesty devices

Simplification must never become exaggeration. Use all of these:

- **Conditional voice** for anything not yet built or run: "would", "could", "we propose". A proposal page that sounds like a product page loses expert readers in one sentence.
- **"Illustration" labels** on every schematic figure and every figure with example data, in the figure itself, not in a footnote.
- **Only numbers from the source.** List them in the brief; anything else is removed in review. No invented percentages, scores, timelines, partners or quotes.
- **No result-shaped graphics without results.** A bar chart with bars of different heights implies outcomes, even unlabelled. Show designs and mechanisms instead (lanes, stacks, flows).

These live in the figure and in the wording. They are not fine print: do not add a source, run or commit line under a figure, or a disclaimer in the footer ("not an official page of ..."), unless the user asks for one. A page that hedges under every figure reads as defensive, and readers skip it anyway.

### 10. The test: could a researcher from the neighbouring field retell each panel in one sentence after ten seconds?

For every panel, write the sentence you hope a reader would say after ten seconds on it. Then show the panel (or a screenshot) to someone outside the project, or simulate it honestly: cover the heading, look at the diagram's last step for ten seconds, and say what it shows. If the retell does not match the intended sentence, the panel fails. Fix the heading first, then the diagram, then cut words.

Record the intended retell per panel in the brief's storyboard so reviewers can apply the test.

## Choosing what each panel shows

Start from the question the reader would ask at that point in the page, then pick the simplest visual that answers it. If a panel seems to need two of these, it is two panels.

| The reader's question | Simplest visual that answers it | Build-up, one step per gesture |
|---|---|---|
| What are the options? | A **fork**: one starting point branching into the alternatives, the chosen path highlighted | the shared start, then the branches, then the choice and why |
| Where does this sit? | A **ladder** (levels) or a **map** (neighbours) with the new work marked | what readers already have, credited to its owners, then the new rung or region |
| What gets stored? | A **record** or **card**: one filled-in example entry with its fields labelled | the empty card, then the fields filling in, then one field highlighted as new |
| What repeats? | A **ring**: the stages of the cycle as labelled stations, a pulse travelling between them | the stations, then one full turn, then what changes on the next turn |
| What would it do with my data? | A **worked example on familiar plots**: the reader's everyday curve or view, with short notes appearing beside it | the plain plot, then the event, then the system's note or correction |
| How do the parts connect? | A **layered build-up**: the parts added one layer at a time, connections drawn as each arrives | the core, then each surrounding part, then the flows between them |
| How would you compare? | **Lanes**: one row per option or condition, the same measure along each | the lanes, then the measure, then where they differ (no invented results) |
| What happens in what order? | A **stepper**: numbered stages, one highlighted per step | each stage in turn, with one line on what goes in and what comes out |

Rules that go with the table:

- The visual answers the question in the panel's heading; if the heading asks something else, change one of them.
- Keep the reader's own vocabulary on the labels, and the formal names in small type or "In full".
- A visual that only decorates (a field of dots, a rotating shape) answers none of these questions: give it labelled stations and a meaning, or cut it.

## Before and after

Invented, generic examples of rewrites that apply the techniques above.

| Before | After | Technique |
|---|---|---|
| "We present a hierarchical Bayesian framework for adaptive experimental design under heteroscedastic noise." | Heading: "Which measurement should we take *next*?" In full (small): the original sentence. | 1, 8 |
| "Our pipeline integrates heterogeneous multi-omic data sources, performs harmonisation, quality control and joint embedding, and supports downstream clustering and trajectory inference." | Heading: "Four data types, *one map* of the cell." Body: "Each data type is cleaned, then placed on the same map." Diagram: four inputs arrive one per step, then merge. | 2, 3 |
| A static figure of the whole architecture with twelve boxes and a long caption. | The same architecture built in six steps, one layer per step, each with a six-word title and one sentence. | 3 |
| "The model achieves robust performance across diverse conditions." (no number in the source) | "We would test the model on <the three conditions named in the source>." | 9 |
| "Existing tools cannot capture why a decision was made." | "Existing tools already record *what* was measured. This work adds *why*." | 5, 9 |
| A grey line with a red cross icon labelled "failure event". | A line drawn green while healthy that turns red at the instant of failure, labelled "Failure" at that point. | 6 |
| A slowly rotating field of dots behind the hero. | The same dots arranged on a ring with four labelled stations, a pulse travelling from one to the next. | 7 |
| "Leveraging cutting-edge AI to revolutionise discovery." | "Software that proposes the next experiment and explains why." | 8 |
| "Epistemic uncertainty is propagated through the provenance graph." | Diagram step: one corrected point turns `--fix`; every conclusion built on it turns `--flag`, labelled "Flagged for review". Caption: "A correction flags every conclusion built on it." | 3, 6, 8 |

## Review checklist for this principle

- [ ] The first content panel after the hero is a question in the reader's words.
- [ ] Every heading is at most 12 words (22 Chinese characters) with at most one accent phrase.
- [ ] No panel body exceeds two short sentences.
- [ ] Every abstract noun on the page has a diagram step that shows it.
- [ ] There is one worked example on views the audience already uses.
- [ ] There is a ladder or map that credits existing work.
- [ ] The four state colours mean the same thing on every panel and always come with a label.
- [ ] Every animation has a written "this shows that ..." sentence in the brief.
- [ ] Every formal statement that was simplified is still available under "In full".
- [ ] Every number appears in the source; every schematic figure says "Illustration"; unbuilt work is conditional.
- [ ] Every panel passed the ten-second retell test, in both languages.
