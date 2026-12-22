export const en: Record<string, string> = {
  $insertMention:
    'Puts a mention at the caret, with a space after it. Call it in an update.',
  'BlockButton.label': 'Name for the tooltip and for screen readers.',
  'BlockButton.isActive':
    'Whether the button is pressed. Reads the document, for example with `$getSelection`.',
  'BlockButton.isDisabled': 'The button stays visible and does nothing.',
  'BlockButton.shortcut': 'Shown in the tooltip, for example `⌘B`.',
  'BlockButton.onPress': 'Changes the document.',
  'BlockKit.name': 'Must differ from the other blocks.',
  'BlockKit.extensions': 'Lexical extensions the block builds on.',
  'BlockKit.nodes': 'Lexical nodes the document may contain.',
  'BlockToolbarRow.children': 'The buttons.',
  'BlockTools.blocks': 'The blocks you gave the editor.',
  'FormatButtons.formats': 'Which ones to show, in the order of the editor.',
  ToolbarFormat: 'A style of text with a button.',
  dividers: 'Lines between parts of a text.',
  quotes: 'Quotes.',
  TaskProgressState: 'Finished and open checklist items.',
  'TaskProgressState.done': 'Checked items.',
};

export const zh: Record<string, string> = {
  $blockAtSelection: '光标外面最近的、符合 `matches` 的节点。',
  $insertMention: '在光标处写入一个提及，后面带一个空格。在 update 里调用。',
  BlockButton: '给块的 `Tools` 用的按钮。传了 `isActive` 就是开关。',
  'BlockButton.label': '名字，显示在提示里，也读给读屏软件。',
  'BlockButton.isActive':
    '按钮是不是按下的样子。可以读文档，比如用 `$getSelection`。',
  'BlockButton.isDisabled': '按钮还在，但按了没反应。',
  'BlockButton.shortcut': '显示在提示里的快捷键，比如 `⌘B`。',
  'BlockButton.onHoverStart': '鼠标移上来时运行，可以先下载按钮要用的东西。',
  'BlockButton.onPress': '按下时改文档。',
  BlockEditor:
    '只带你引入的块的编辑器。存的 JSON 和 `Editor` 一样，样子也一样，用不到的块不会进你的应用。',
  'BlockEditor.blocks': '除了文字还能写什么。只在编辑器出现时读一次。',
  'BlockEditor.toolbar':
    '`false` 不显示工具栏，传元素就用你的。正文很长、页面滚动时，它留在屏幕上。',
  BlockKit:
    '`BlockEditor` 的一种内容。需要的东西都在里面，没引入的块不会留下任何代码。',
  'BlockKit.name': '不能和别的块重名。',
  'BlockKit.extensions': '这个块用到的 Lexical 扩展。',
  'BlockKit.nodes': '文档里可以出现的 Lexical 节点。',
  'BlockKit.register': '注册命令和快捷键，返回清理函数。',
  'BlockKit.markdown': '打字和粘贴 Markdown 的规则，页面画完以后才下载。',
  'BlockKit.Tools': '工具栏按钮。',
  'BlockKit.Layer': '画在正文上面的控件，跟着正文滚动。',
  'BlockKit.Provider': '包在编辑器外面，放这个块要读的设置。',
  BlockToolbarRow: '一排按钮。Tab 只停一次，里面用方向键移动。',
  'BlockToolbarRow.children': '按钮。',
  BlockTools: '每个块自带的按钮。',
  'BlockTools.blocks': '传给编辑器的那些块。',
  FormatButtons: '加粗、斜体等按钮，也可以只留几个。',
  'FormatButtons.formats': '要显示哪几个，顺序和编辑器一样。',
  ToolbarFormat: '有按钮的文字样式。',
  checkLists: '待办列表。',
  codeBlocks: '代码块，带高亮、语言菜单和 Mermaid 图表。',
  dividers: '分割线。',
  headings:
    '标题。工具栏里有 1 到 3 级，Markdown 和存好的文档里 1 到 6 级都行。',
  images: '用网址插入图片。',
  imagesWithUpload:
    '用网址或文件插入图片，也能拖进来或粘贴。文件存到哪里由你决定。',
  links: '链接按钮。打出或粘贴的网址也会变成链接。',
  lists: '项目列表和编号列表，按 Tab 缩进。',
  quotes: '引用。',
  tables: '表格，在边上加减行和列。',
  toggleBlock: '把选中的块变成另一种，再按一次变回文字。',
  useEditorValue: '跟着文档或选区变化的一个值。只能返回数字、字符串或真假值。',
  setMarkdown:
    '换掉整篇文档，比如套用模板。光标放到第一个空行，没有就放到最后。撤销一步就能还原。',
  useTaskProgress: '文档里的待办完成了几项。',
  TaskProgressState: '完成和没完成的待办。',
  'TaskProgressState.done': '勾上的有几项。',
  'TaskProgressState.total': '一共几项。没有待办列表时是 0。',
};

export const defaults: Record<string, string> = {
  'BlockButton.isActive': '',
  'BlockButton.shortcut': '',
  'BlockButton.onHoverStart': '',
  'FormatButtons.formats': 'all five',
};
