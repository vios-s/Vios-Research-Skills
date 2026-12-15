# Orchestration: a lead and subagents

A page with eight to fifteen panels and several diagram modules can be built by one agent, but the diagram modules parallelise well. The page this skill comes from had nine modules written at the same time by separate agents. It worked because of the order of work below; most of the problems it hit came from breaking one of these rules.

## Order of work

1. **Lead writes the brief and the interface first.** Before any subagent starts: `docs/brief.md` (content rules, panel map, copy budget, tokens, imagery table, module contract, definition of done), the scaffold running, the viz loader and the harness working with the example module. A module author must be able to open `dev/harness.html?viz=<their module>` on day one.
2. **Lead writes the shared files**: `index.html` (all panels, all mounts, all stylesheet links, stub `css/viz/<name>.css` files), `tokens.css`, `base.css`, `main.js`, `deck.js`, `i18n.js`, the string files. Shared files stay with the lead for the whole build.
3. **Subagents build modules in parallel**, each with an authoring brief like the one below.
4. **Lead integrates and reviews** in a visible browser, after all module work has stopped.
5. **Lead runs the QA matrix and the audit**, then SEO and deploy.

## One owner per file

- A module author owns exactly `js/viz/<name>.js` and `css/viz/<name>.css`. Nothing else.
- Problems in shared files (a split panel whose column height collapses, a missing token, a deck bug) are **reported to the lead**, who fixes them once. Authors work around them inside their own files and say so in the report. Several local patches to one shared bug produce several different bugs.
- Shared files may change under a module author while they work: they re-read rather than assume, and if the harness is briefly broken by an in-progress edit, they wait and retry.

## The authoring brief for a module subagent

Give each subagent:

- The goal in one sentence and what the module explains ("This shows that ...").
- Files to read first: `docs/brief.md` in full (their panel's storyboard entry, content rules, copy budget, visual system, imagery, contract, definition of done), `js/main.js` (`createCtx`, `mountViz`), `js/deck.js` (when `enter`, `goToStep`, `leave` are called), `js/viz/example-steps.js`, `css/tokens.css`, their panel's markup in `index.html`, `dev/harness.html`.
- The files they own, and the rule that they touch nothing else, do not run git, do not start or stop servers.
- The local server URL and harness URL.
- Browser rules (below).
- The quality bar: precise geometry, thin 1px strokes, generous space, a clear focal point at every step, weighted motion, nothing that looks like a default chart library. Every step must be worth a screenshot. When in doubt, remove elements.
- What to report (below).

## Measured reports

"Verified" is not a report. Ask for numbers:

- Files written; the step list as implemented, with each step's caption.
- Per viewport and language: "container 536 x 592, ring 332px, smallest label 13px, no overflow".
- What was watched in motion and what was seen ("dot stays on the line end, max distance 0.8px").
- Flow mode at 390x844 and reduced motion: what each shows.
- Console: errors from the module, or "none".
- What is rough, any deviation from the brief and why, anything needed from shared files.

## The author's self-check does not replace the lead's review

Several authors on the source page honestly reported "could not see real motion" (their browser pane was hidden or throttled). The lead must watch those modules in a visible browser personally. Treat an author's report as a claim to be checked, especially for motion and for fit at sizes the author did not test.

## Shared browser pitfalls

When several agents share one browser (for example a desktop app's browser pane):

- **Each agent creates its own tab and acts only in that tab.** Agents that navigate or close tabs they did not create break each other's checks silently.
- Reset any viewport emulation on your tab when finished, and close your tab.
- A hidden pane throttles animation for everyone: scripted checks still work (`javascript_tool`, console reads), but motion cannot be verified; report that explicitly.
- The final visual review happens once, after every agent has finished editing, in one tab, by the lead.

## Forwarding user feedback

- Pass the user's feedback to the responsible owner **verbatim**, not paraphrased.
- Add a testable acceptance criterion: "dot within 1.5px of the line end at every frame", "no photograph pixel under any text box at 1920x1080", "heading at most two lines at 1280x720 in both languages".
- Check the fix against that criterion, then tell the user what changed.

## When not to use subagents

For fewer than three modules, or when the brief is still changing, one agent is faster: coordination costs more than it saves until the interfaces are stable.
