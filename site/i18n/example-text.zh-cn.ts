/**
 * What the examples in `site/examples` say on Chinese pages: the English string
 * in the source, then the Chinese one. An example that is not here either picks
 * its own language or has no words of its own.
 */
export const chineseExampleText: Record<string, Record<string, string>> = {
  'ai-diff': {
    '## Launch notes': '## 上线说明',
    'The draft is ready for review.': '草稿已经写好，请大家看一看。',
    '- Draft the changelog': '- 写更新日志',
    '- Share the draft': '- 分享草稿',
    'Publish on Friday.': '周五发布。',
    draft: '草稿',
    'final copy': '定稿',
    ' for review': '，请大家看一看',
    'Publish on Friday': '周五发布',
    'Share the draft': '分享草稿',
    'Announce the release': '宣布新版本',
    'Share the final copy': '分享定稿',
  },
  annotations: {
    ' is read as Tokyo.': ' 就是我们说的东京。',
    'Select 京都 and add the reading きょうと.':
      '选中 京都，给它加上读音 きょうと。',
  },
  'bare-composition': {
    '- [x] Fallback checkbox\n- [ ] Click and type Space':
      '- [x] 带好笔记本\n- [ ] 点一下方框，或者按空格',
  },
  'block-formatting': {
    'A centered paragraph': '这一段居中',
    'Click a line to change its alignment': '点一行文字，改它的对齐方式',
    'Use indent or Tab to nest this item': '按 Tab 或点缩进，让这一项退后一级',
  },
  'block-gutter': {
    'A document in three blocks': '三个块组成的文档',
    'Hover or tap this paragraph. Open its handle to turn it into a heading, color it or make a copy.':
      '把鼠标移到这一段，或者点一下它。打开左边的把手，可以把它变成标题、换颜色或者复制一份。',
    'Drag the handle to reorder. Without a mouse, press Ctrl + / for the menu, or Cmd + / on a Mac.':
      '拖动把手可以调整顺序。不用鼠标时，按 Ctrl + / 打开菜单，Mac 上按 Cmd + /。',
  },
  'character-limit': {
    'Review the changes before publishing the new release notes.':
      '发布更新说明之前，先把每一处改动看一遍，确认链接能打开、截图是新的，再请一位同事读一读标题和摘要，最后发给全组。',
  },
  'click-to-edit': {
    'Bring the paperback edition to book club on Thursday.':
      '周四的读书会，记得带平装本。',
  },
  commands: {
    'Click this paragraph or select a few words, then use the buttons below.':
      '点一下这段文字，或者选中几个字，再点下面的按钮。',
  },
  comments: {
    'heroui-editor-comments-example': 'heroui-editor-comments-example-zh-CN',
    '## Launch notes': '## 上线说明',
    'The draft is ready for review.': '草稿已经写好，请大家看一看。',
    'Select a few words, choose Comment in the selection toolbar, then reply or click a thread to jump to its highlight.':
      '选中几个字，在选区工具栏里点“评论”。写好以后可以回复，点一条评论会跳到它标出的文字。',
    '- Draft the changelog': '- 写更新日志',
    '- Share the release notes': '- 分享更新说明',
  },
  'compact-editor': {
    'Mina found the missing screenshots.': 'Mina 找到了缺的那几张截图。',
    'They are in the shared folder, sorted by date.':
      '都在共享文件夹里，按日期排好了。',
  },
  'content-state': {
    'Edit this note, save a snapshot, then make another change.':
      '改一改这段文字，保存快照，然后再改一次。',
  },
  'custom-composition': {
    '- [x] Check the shortcuts\n- [ ] Add a screenshot':
      '- [x] 核对快捷键\n- [ ] 补一张截图',
  },
  'custom-theme': {
    'The same document, with colors inherited from HeroUI. Select some text to try the controls.':
      '同一篇文档，颜色跟着 HeroUI 走。选中几个字，试试工具栏。',
  },
  equations: {
    'For a circle of radius ': '半径为 ',
    ', the area is': ' 的圆，面积是',
  },
  feedback: {
    'Which draft should we publish?': '先发哪一篇？',
    'The photo essay': '图片故事',
    'The interview': '人物访谈',
    'The opening paragraph draws me in.': '开头这段很吸引人。',
  },
  'find-replace': {
    '## Release checklist': '## 发布清单',
    'Draft the notes, review the draft with Mina, then publish the draft.':
      '写好草稿，和 Mina 一起看草稿，再把草稿发出去。',
    '- Draft the changelog': '- 写更新日志',
    '- Share the draft': '- 分享草稿',
    '| Step | Owner |': '| 步骤 | 负责人 |',
    '| Draft | Mina |': '| 写草稿 | Mina |',
    '| Review | Leo |': '| 审阅 | Leo |',
    'Press Ctrl or Command F to search this document, and open the replace row':
      '按 Ctrl 或 Command 加 F 搜索这篇文档，再打开替换，',
    'to change every draft at once.': '一次改掉所有的“草稿”。',
  },
  'floating-toolbar': {
    'Select a few words in this sentence to open the selection toolbar.':
      '在这句话里选中几个字，选区工具栏就会出现。',
    'Make them bold, add a link, or try combining formats.':
      '可以加粗、加链接，也可以几种格式一起用。',
  },
  'floating-toolbar-disabled': {
    'Select this text. Use the fixed toolbar above to format it.':
      '选中这段文字，用上方固定的工具栏改格式。',
  },
  images: {
    'Choose an image up to 2 MB.': '请选择 2 MB 以内的图片。',
    '/reader/line-width-en.webp': '/reader/line-width-zh.webp',
    'The same paragraph set in short, medium and long lines':
      '同一段文字，分别排成短行、中行和长行',
    'The same paragraph in three widths': '同一段文字的三种行宽',
    'Green hills under a low sun': '夕阳下的青山',
    'Two sailing boats on a lake': '湖上的两只帆船',
    'Sand dunes in the afternoon': '午后的沙丘',
  },
  'inline-formats': {
    Bold: '加粗',
    ', ': '、',
    italic: '斜体',
    underline: '下划线',
    strikethrough: '删除线',
    ', and ': '和',
    'inline code': '行内代码',
    '. Select any text to change its format.': '。选中任意文字就能改格式。',
    'Use ': '用',
    'More formatting': '更多格式',
    ' for H': '可以写出 H',
    'O and m': 'O 和 m',
    '.': '。',
  },
  'keyboard-shortcuts': {
    'Agenda for Thursday': '周四会议',
    'Read the draft, choose a cover, set the date.': '读草稿，选封面，定日期。',
  },
  'link-paste': {
    'Select ': '选中',
    'the release notes': '更新说明',
    ' and paste a web address to link the selected words.':
      '这几个字，粘贴一个网址，它们就变成链接。',
    'Or paste the address here on its own. ': '也可以把网址单独粘贴在这里。',
  },
  markdown: {
    '## Release notes\n\n- [x] Write the draft\n- [ ] Share with the team\n\nA **small** update worth sharing.':
      '## 更新说明\n\n- [x] 写好草稿\n- [ ] 发给团队\n\n一次**很小**、但值得告诉大家的更新。',
  },
  mermaid: {
    '```mermaid\nflowchart LR\n  A[Draft] --> B{Ready?}\n  B -->|yes| C[Publish]\n  B -->|not yet| D[Revise]\n  D --> A\n```':
      '```mermaid\nflowchart LR\n  A[写草稿] --> B{写好了吗？}\n  B -->|好了| C[发布]\n  B -->|还没有| D[修改]\n  D --> A\n```',
  },
  'plain-editor': {
    'Lunch is at 12:30 on Thursday.': '周四 12:30 一起吃午饭。',
    'The room is on the third floor, next to the library.':
      '在三楼，图书室旁边那一间。',
  },
  'read-only-editor': {
    'Published notes': '已发布的说明',
    'The document keeps its ': '这篇文档不能编辑，但',
    formatting: '格式',
    ' while editing is disabled. You can still select and copy text.':
      '都还在。文字照样可以选中和复制。',
  },
  regions: {
    'Review the release notes': '检查更新说明',
    'Check that each change links back to its issue.':
      '每一处改动都要能点回对应的问题。',
    Draft: '草稿',
    Review: '审阅',
    Publish: '发布',
    'What needs a second pass?': '哪些要再看一遍？',
    'The mobile layout and the keyboard shortcuts.': '手机布局和快捷键。',
  },
  'seeded-editor': {
    'Release notes': '更新说明',
    'A few things worth sharing with the team.': '有几件事想告诉大家。',
    'Draft the announcement': '写好公告',
    'Review the changes together': '一起过一遍改动',
    'Keep it clear. Ship something useful.': '说清楚，做有用的东西。',
  },
  'sheet-editor': {
    'Ask three readers to test the new search filters before Friday.':
      '周五之前，请三位读者试用新的搜索筛选。',
  },
  'simple-editor': {
    'The new cover arrived this morning.': '新封面今天早上送到了。',
    'It looks better in print than on screen.': '印出来比屏幕上好看。',
  },
  'slash-menu': {
    'Agenda for Thursday': '周四会议',
  },
  'slash-menu-disabled': {
    'Two chairs are missing from the meeting room.': '会议室少了两把椅子。',
    'The front desk will order them on Monday.': '前台周一会去订。',
  },
  tables: {
    '| Task | Owner | Status |': '| 任务 | 负责人 | 状态 |',
    '| Draft | Mina | Done |': '| 草稿 | Mina | 已完成 |',
    '| Review | Leo | In progress |': '| 审阅 | Leo | 进行中 |',
    '| Cover photo | Ada | Waiting for the printer |':
      '| 封面照片 | Ada | 等印刷厂回复 |',
    '| Final copy | Mina | Not started |': '| 定稿 | Mina | 还没开始 |',
  },
  'toolbar-bottom': {
    'Thanks for the quick reply.': '谢谢你这么快回复。',
    'Friday works for me. I will bring the printed copies.':
      '周五我可以，打印好的稿子我带过去。',
  },
  'toolbar-top': {
    'The train leaves at 9:05 from platform 4.': '火车 9:05 开，在 4 站台。',
    'Leo has the tickets. Mina brings the camera.':
      '票在 Leo 那里，Mina 带相机。',
  },
  'writing-tools': {
    'Ask [reviewer] to check the captions. #release':
      '请 [审稿人] 看一下图片说明。#发布',
    'Type @, :wave or rel on the next line.':
      '在下一行输入 @、:wave 或 rel 试试。',
  },
};
