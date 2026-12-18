// English strings. Keys match data-i18n / data-i18n-html / data-i18n-attr in
// index.html. Copy budget (references/visual-system.md): heading <= 12 words
// and <= 2 lines at 1280px; body <= two short sentences; step caption = a
// title of <= 6 words + <= 2 sentences. Headings may hold ONE
// <em class="accent"> phrase. The placeholder copy below describes the rule
// for its own slot: replace it with real copy that obeys the same rule.
// Before the copy is shown to anyone, give it a humanizer pass (the
// `humanizer` skill): name things plainly ("Authors", not "The people
// behind X").
export default {
  'meta.title': '{{PROJECT_TITLE}} | {{KIND_OF_WORK}}',
  'meta.description': '{{ONE_SENTENCE_DESCRIPTION}}',
  'meta.ogTitle': '{{PROJECT_TITLE}}',
  'meta.ogImageAlt': '{{OG_IMAGE_ALT}}',

  'a11y.skip': 'Skip to content',

  'nav.label': 'Primary',
  'nav.home': 'Back to top',
  'nav.brand': '{{SHORT_TITLE}}',
  'nav.question': 'Question',
  'nav.idea': 'Idea',
  'nav.system': 'System',
  'nav.stages': 'Plan',
  'nav.people': 'People',
  'nav.menuOpen': 'Open menu',
  'nav.menuClose': 'Close menu',
  'nav.langLabel': 'Language: English. Switch to Simplified Chinese',

  'motion.reduce': 'Reduce motion',
  'theme.light': 'Light theme', // toggle label; aria-pressed carries the state

  // Phone step strip under a figure (js/flow-steps.js)
  'flow.prev': 'Previous step',
  'flow.next': 'Next step',
  'flow.step': 'Step {n} of {count}',

  'rail.label': 'Panels',
  'rail.goTo': 'Go to',
  'panel.top': 'Overview',
  'panel.question': 'Question',
  'panel.idea': 'Idea',
  'panel.system': 'System',
  'panel.stages': 'Plan',
  'panel.outputs': 'Outputs',
  'panel.people': 'People',
  'panel.references': 'References',

  'hero.eyebrow': '{{KIND_OF_WORK}} · {{STATUS}} · {{DATE}}',
  'hero.title1': 'A heading in two short lines,',
  'hero.title2': 'with one <em class="accent">accent phrase</em>',
  'hero.sub': 'One sentence a newcomer could repeat: what this is and who it is for. Add a second only if it names who is involved.',
  'hero.byline': '{{AUTHOR_NAME}}, {{AFFILIATION}}.',
  'hero.hint': 'Scroll or press ↓',
  'hero.scroll': 'Scroll',

  'cta.primary': 'Read the full document (PDF)',
  'cta.primaryAria': 'Read the full document (PDF, opens in a new tab)',
  'cta.meta': '{{PAGE_COUNT}} pages · PDF',

  'question.eyebrow': 'The question',
  'question.text': 'Open with the question your reader <em class="accent">already asks</em>.',
  'question.fullLabel': 'In full',
  'question.full': 'The precise, formal statement goes here in small type, under the plain one. Readers who want rigour find it; nobody else is stopped by it.',

  'idea.eyebrow': 'Split panel',
  'idea.heading': 'One idea per panel, shown <em class="accent">one step at a time</em>.',
  'idea.body': 'At most two short sentences. The diagram beside them carries the explanation.',
  'idea.summary': 'Text summary of the diagram for search engines and screen readers: what it shows at its final step, in two or three sentences.',

  'system.eyebrow': 'Wide panel',
  'system.heading': 'A wide diagram for <em class="accent">the whole system</em>',
  'system.lede': 'A one sentence lede naming what the diagram builds up.',
  'system.summary': 'Text summary of the wide diagram: every part it names and how they connect, in plain sentences.',
  'system.chip1': 'Principle one in five words',
  'system.chip2': 'Principle two in five words',
  'system.chip3': 'Shown on the last step',

  'stages.eyebrow': 'Stepper panel',
  'stages.heading': 'A stepper for <em class="accent">stages or phases</em>',
  'stages.colDo': 'What would happen',
  'stages.colCheck': 'What we would check',
  'stages.s1.name': '1. First stage',
  'stages.s1.do': 'One sentence on what happens in this stage.',
  'stages.s1.check': 'One sentence on how its success is judged.',
  'stages.s2.name': '2. Second stage',
  'stages.s2.do': 'Each reader step highlights one stage. All stay visible.',
  'stages.s2.check': 'Use conditional voice for work not yet done.',
  'stages.s3.name': '3. Third stage',
  'stages.s3.do': 'Keep the three stages parallel in length and grammar.',
  'stages.s3.check': 'Only numbers that appear in the source document.',

  'outputs.eyebrow': 'Text and photograph',
  'outputs.heading': 'Text beside a photograph at <em class="accent">full strength</em>',
  'outputs.lede': 'The photograph has its own column. It never sits faded behind the text.',
  'outputs.colUse': 'What a reader could do with it',
  'outputs.o1.title': 'Output name in four words',
  'outputs.o1.body': 'What a reader could do with it, in one sentence.',
  'outputs.o2.title': 'Second output name',
  'outputs.o2.body': 'Parallel rows read faster than paragraphs.',
  'outputs.o3.title': 'Third output name',
  'outputs.o3.body': 'Three rows is a good maximum for one panel.',

  'people.heading': '<em class="accent">Authors</em> and affiliations',
  'people.nextEyebrow': 'Next step',
  'people.next1': 'The one thing you want the reader to do next, in one sentence.',
  'people.next2': 'A second sentence for conditions or credit, if needed.',
  'people.r1.affil': '{{AFFILIATION}}',
  'people.r1.text': 'Their role in this work, in one sentence.',
  'people.r2.affil': '{{AFFILIATION_2}}',
  'people.r2.text': 'Credit what they already have before what is new.',
  'people.r3.affil': '{{AFFILIATION_3}}',
  'people.r3.text': 'Logos need permission: transparent files, no watermark.',

  'refs.heading': 'References',
  'refs.r1': 'Author et al., “Title of the first reference,” Venue (Year).',
  'refs.r2': 'Author et al., “Title of the second reference,” Venue (Year).',
  'refs.r3': 'Author et al., “Title of the third reference,” Venue (Year).',

  'footer.line': '{{PROJECT_TITLE}} · {{AFFILIATION}}', // names the page; no disclaimer unless the brief asks for one
  'footer.top': 'Back to top',

  'img.hero': 'Placeholder: replace with a photograph and describe it here, starting with “Illustration:” if it is generated',
  'img.question': 'Placeholder photograph for the question panel',
  'img.stages': 'Placeholder photograph strip above the stages',
  'img.outputs': 'Placeholder photograph beside the outputs',
  'img.closing': 'Placeholder photograph across the lower half of the people panel',
};
