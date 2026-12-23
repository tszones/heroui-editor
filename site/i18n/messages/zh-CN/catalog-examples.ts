export const exampleCategories = {
  Writing: '写作',
  Formatting: '格式',
  Blocks: '块',
  Document: '文档',
};

export const exampleMeta = {
  'basic-editor': {
    title: '编辑器',
    description: '默认的写作界面，带格式工具栏。',
  },
  'seeded-editor': {
    title: '带初始内容的文档',
    description: '从标题、列表和引用开始，而不是一张白纸。',
  },
  'writing-tools': {
    title: '提及与补全建议',
    description: '输入 @ 提到某人，输入 : 找表情，输入 rel 补全常用语。',
  },
  'character-limit': {
    title: '字符上限',
    description: '超出上限的文字会标出来，删到不超为止。',
  },
  'allowed-blocks': {
    title: '限制可用块',
    description: '只能用列表、引用和代码块的简短输入框。',
  },
  regions: {
    title: '卡片、分栏与折叠区',
    description: '用 Tab 在不同区域间切换，或点开折叠箭头查看答案。',
  },
  embeds: {
    title: '媒体嵌入',
    description:
      '在空行粘贴 YouTube、Figma 或 X 链接。YouTube 默认加载，Figma 和 X 按需加载。',
  },
  equations: {
    title: '公式',
    description: '打开公式编辑 LaTeX，或插入行内公式与独立公式。',
  },
  annotations: {
    title: '注音标注',
    description: '选中词语后选择“插入 → 注音标注”，点击读音即可修改。',
  },
  feedback: {
    title: '投票与评分',
    description: '选择答案或给草稿评分，选项会保存在当前文档中。',
  },
  'right-to-left': {
    title: '从右到左书写',
    description: '阿拉伯语文档，文字和控件都从右往左排。',
  },
  tables: {
    title: '表格',
    description: '编辑单元格、切换表头，以及插入或删除行列。',
  },
  images: {
    title: '图片',
    description: '通过 URL 插入或选择本地图片，文件只留在当前浏览器中。',
  },
  files: {
    title: '视频和附件',
    description:
      '输入 /视频 或 /附件，也可以把文件拖进正文。文件只留在这个浏览器里。',
  },
  'heading-links': {
    title: '标题链接',
    description: '把鼠标移到标题上，复制这一节的链接。',
  },
  fullscreen: {
    title: '全屏写作',
    description: '写作时让编辑器铺满窗口，按 Esc 返回。',
  },
  'source-view': {
    title: '源代码视图',
    description: '在写作和 Markdown、HTML 源代码之间切换。',
  },
  variables: {
    title: '变量',
    description: '输入 {{ 插入姓名或公司名，发邮件时换成真实内容。',
  },
  'list-numbering': {
    title: '列表编号',
    description: '从任意数字开始，使用字母，或接着上一个列表编号。',
  },
  'plain-editor': {
    title: '没有工具栏',
    description:
      '没有工具栏、斜杠菜单和选区工具栏，Markdown 快捷输入仍然有效。',
  },
  'compact-editor': {
    title: '备注输入框',
    description: '简短备注输入框。选中文字即可格式化，或输入 / 插入块。',
  },
  'simple-editor': {
    title: '简短工具栏',
    description: '备注上方是一条简短的格式工具栏。',
  },
  'toolbar-top': {
    title: '工具栏在上',
    description: '格式工具栏在文档上方。',
  },
  'toolbar-bottom': {
    title: '工具栏在下',
    description: '格式工具栏在文档下方。',
  },
  'inline-formats': {
    title: '行内格式',
    description: '高亮文字、使用上标或下标，以及清除格式。',
  },
  'link-paste': {
    title: '粘贴链接',
    description: '直接粘贴 URL，或粘贴到想保留的文字上。',
  },
  'block-formatting': {
    title: '对齐与列表',
    description: '将段落居中，再通过工具栏或 Tab 缩进列表。',
  },
  'code-block': {
    title: '代码块',
    description: '选好语言，代码自动上色。',
  },
  mermaid: {
    title: 'Mermaid 图表',
    description: '在代码块里写 Mermaid，图表就画在下面。',
  },
  'ai-diff': {
    title: 'AI 建议（模拟）',
    description: '逐条接受或拒绝事先写好的 AI 修改，再导出改完的文章。',
  },
  comments: {
    title: '评论',
    description: '选中文字写评论，再回复、跳到原文，或者删除。',
  },
  'find-replace': {
    title: '查找与替换',
    description: '在正文、表格和代码里查找，替换一处或全部替换。',
  },
  'open-word': {
    title: '打开 Word 文档',
    description: '把 .docx 文件拖进编辑器，接着往下改。',
  },
  'own-blocks': {
    title: '自己的块',
    description: '商品卡片、投票和工单，每个只写了一个文件。',
  },
  'own-commands': {
    title: '自己的命令',
    description: '从菜单、按钮或快捷键插入日期。',
  },
  'suggestion-menus': {
    title: '自定义建议菜单',
    description: '输入 # 选话题，输入 $ 选币种。',
  },
  'slash-menu': {
    title: '斜杠菜单',
    description: '输入 / 插入块，继续输入即可筛选列表。',
  },
  'block-gutter': {
    title: '块把手',
    description: '点开把手可以转换、上色、复制或移动块，也可以直接拖动。',
  },
  'floating-toolbar': {
    title: '选区工具栏',
    description: '选中文字，工具栏就出现在旁边。',
  },
  markdown: {
    title: 'Markdown',
    description: '导入 Markdown 文本，并把当前文档重新导出。',
  },
  'content-state': {
    title: '保存与恢复',
    description: '保存 JSON 快照，继续编辑后再恢复。',
  },
  'block-editor': {
    title: '只装需要的块',
    description:
      '只有标题、列表和链接，下载量小三分之一。想要别的块，再引入一个就行。',
  },
  'document-reader': {
    title: '显示已保存的文档',
    description: '直接用 JSON 画出一篇已发布的文章，带目录，页面上没有编辑器。',
  },
  'read-only-editor': {
    title: '只读模式',
    description: '能看、能复制，不能改。',
  },
  'keyboard-shortcuts': {
    title: '键盘快捷键',
    description: '没有工具栏，全用快捷键和 Markdown 写法。',
  },
  commands: {
    title: '命令',
    description: '通过自己的按钮控制块类型和行内格式。',
  },
  'custom-composition': {
    title: '自己搭编辑器',
    description: '工具栏、斜杠菜单和选区工具栏都由你自己摆放。',
  },
};
