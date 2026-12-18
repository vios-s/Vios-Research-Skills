// Simplified Chinese strings. Same keys as en.js. Write each string in
// Chinese from the meaning, never word for word from the English (an author
// list is "作者与单位", not "X 背后的人"), then give it a humanizer pass
// (`humanizer-zh` where installed). Chinese copy budget:
// heading <= 22 characters; body <= two short sentences. Accent phrases are
// colour only (never italic). Keep technical terms in English where
// researchers in the field would. After changing this file, rebuild the
// heading font subset: python tools/build-cjk-subset.py
export default {
  'meta.title': '{{PROJECT_TITLE_ZH}}｜{{KIND_OF_WORK_ZH}}',
  'meta.description': '{{ONE_SENTENCE_DESCRIPTION_ZH}}',
  'meta.ogTitle': '{{PROJECT_TITLE_ZH}}',
  'meta.ogImageAlt': '{{OG_IMAGE_ALT_ZH}}',

  'a11y.skip': '跳到正文',

  'nav.label': '主导航',
  'nav.home': '回到顶部',
  'nav.brand': '{{SHORT_TITLE_ZH}}',
  'nav.question': '问题',
  'nav.idea': '思路',
  'nav.system': '系统',
  'nav.stages': '计划',
  'nav.people': '成员',
  'nav.menuOpen': '打开菜单',
  'nav.menuClose': '关闭菜单',
  'nav.langLabel': '语言：简体中文。切换为英文',

  'motion.reduce': '减少动效',
  'theme.light': '浅色主题',

  'flow.prev': '上一步',
  'flow.next': '下一步',
  'flow.step': '第 {n} 步，共 {count} 步',

  'rail.label': '页面导航',
  'rail.goTo': '跳转到',
  'panel.top': '概览',
  'panel.question': '问题',
  'panel.idea': '思路',
  'panel.system': '系统',
  'panel.stages': '计划',
  'panel.outputs': '成果',
  'panel.people': '成员',
  'panel.references': '参考文献',

  'hero.eyebrow': '{{KIND_OF_WORK_ZH}} · {{STATUS_ZH}} · {{DATE_ZH}}',
  'hero.title1': '标题不超过二十二个汉字，',
  'hero.title2': '只强调<em class="accent">一个短语</em>',
  'hero.sub': '用一句话说清这是什么、写给谁看。只有需要交代参与者时才加第二句。',
  'hero.byline': '{{AUTHOR_NAME}}，{{AFFILIATION_ZH}}。',
  'hero.hint': '滚动或按 ↓',
  'hero.scroll': '向下滚动',

  'cta.primary': '阅读完整文档（PDF）',
  'cta.primaryAria': '阅读完整文档（PDF，在新标签页打开）',
  'cta.meta': '{{PAGE_COUNT}} 页 · PDF',

  'question.eyebrow': '问题',
  'question.text': '从读者<em class="accent">已经在问</em>的问题开始。',
  'question.fullLabel': '完整表述',
  'question.full': '严格、正式的表述放在这里，用小字排在通俗说法下面。想看严谨版本的人能找到，其他读者也不会被它挡住。',

  'idea.eyebrow': '分栏页',
  'idea.heading': '一屏一个意思，<em class="accent">一步一步</em>展开。',
  'idea.body': '正文最多两句短句。旁边的图负责讲清楚。',
  'idea.summary': '给搜索引擎和读屏软件的图示文字摘要：用两三句话说明图在最后一步呈现了什么。',

  'system.eyebrow': '宽幅页',
  'system.heading': '用一张宽幅图展示<em class="accent">整个系统</em>',
  'system.lede': '用一句导语说明这张图会逐步搭出什么。',
  'system.summary': '宽幅图的文字摘要：用平实的句子写出图中每个部分以及它们之间的关系。',
  'system.chip1': '第一条原则，五个词以内',
  'system.chip2': '第二条原则，五个词以内',
  'system.chip3': '最后一步才出现',

  'stages.eyebrow': '分阶段页',
  'stages.heading': '用步进条展示<em class="accent">阶段或步骤</em>',
  'stages.colDo': '将要做什么',
  'stages.colCheck': '我们会检查什么',
  'stages.s1.name': '1. 第一阶段',
  'stages.s1.do': '用一句话说明这一阶段做什么。',
  'stages.s1.check': '用一句话说明怎样判断它是否成功。',
  'stages.s2.name': '2. 第二阶段',
  'stages.s2.do': '读者每前进一步，高亮一个阶段，其余阶段始终可见。',
  'stages.s2.check': '尚未完成的工作用条件语气。',
  'stages.s3.name': '3. 第三阶段',
  'stages.s3.do': '三个阶段的长度和句式保持一致。',
  'stages.s3.check': '只使用来源文件里出现过的数字。',

  'outputs.eyebrow': '文字与照片',
  'outputs.heading': '文字旁边放一张<em class="accent">不打折扣</em>的照片',
  'outputs.lede': '照片占自己的一栏，不以半透明的方式垫在文字下面。',
  'outputs.colUse': '读者可以用它做什么',
  'outputs.o1.title': '成果名称，四个词以内',
  'outputs.o1.body': '用一句话说明读者可以用它做什么。',
  'outputs.o2.title': '第二项成果',
  'outputs.o2.body': '并列的条目比段落读得更快。',
  'outputs.o3.title': '第三项成果',
  'outputs.o3.body': '一屏最多放三条。',

  'people.heading': '<em class="accent">作者</em>与单位',
  'people.nextEyebrow': '下一步',
  'people.next1': '你希望读者接下来做的那一件事，用一句话写。',
  'people.next2': '如有条件或署名约定，再加一句。',
  'people.r1.affil': '{{AFFILIATION_ZH}}',
  'people.r1.text': '用一句话写清此人在这项工作中的角色。',
  'people.r2.affil': '{{AFFILIATION_2_ZH}}',
  'people.r2.text': '先肯定对方已有的成果，再说新的部分。',
  'people.r3.affil': '{{AFFILIATION_3_ZH}}',
  'people.r3.text': '放机构标志须先获许可，用透明底、无水印的原文件。',

  'refs.heading': '参考文献',
  'refs.r1': 'Author et al., “Title of the first reference,” Venue (Year).',
  'refs.r2': 'Author et al., “Title of the second reference,” Venue (Year).',
  'refs.r3': 'Author et al., “Title of the third reference,” Venue (Year).',

  'footer.line': '{{PROJECT_TITLE_ZH}} · {{AFFILIATION_ZH}}',
  'footer.top': '回到顶部',

  'img.hero': '占位图：请替换为照片并在此描述；如为生成图片，以“示意：”开头',
  'img.question': '问题页的占位照片',
  'img.stages': '阶段上方的占位照片条',
  'img.outputs': '成果旁边的占位照片',
  'img.closing': '成员页下半部分的占位照片',
};
