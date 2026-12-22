export const en: Record<string, string> = {
  SlashMenuPlacement: 'Where the slash menu opens.',
  SlashMenuState: 'The open menu and what one can do with it.',
  SlashMenuItem: 'One entry of the slash menu.',
  'SlashMenuItem.label': 'Name in the language of the editor.',
  'SlashMenuItem.group': 'The group it belongs to.',
  SlashMenuGroup: 'Entries of one kind.',
  'SlashMenuGroup.id': 'Which kind.',
  'SlashMenuGroup.label': 'Heading in the language of the editor.',
  'SlashMenuGroup.items': 'The entries.',
  SlashMenuGroupId: 'The kinds of entries.',
  'SlashMenuSection.label': 'The heading.',
  'SlashMenuOption.item': 'The entry it stands for.',
  'SlashMenu.children': 'Your panel, instead of the built-in one.',
  DocumentOutline: 'The headings and the one being read.',
  'DocumentOutline.entries': 'Headings, in document order.',
  OutlineEntry: 'One heading.',
  'OutlineEntry.key': 'Pass it to `goTo`.',
  'OutlineEntry.level': 'Level of the heading.',
  'OutlineEntry.text': 'Its text.',
  'EditorPanel.aria-label': 'Name for screen readers.',
  'EditorPanel.side': 'Side of the text it sits on, or `float`.',
  'EditorOverlayScope.commentAuthor':
    'Name on new comments. Without it, “You” in the language of the editor.',
  'EditorOverlayScope.children': 'The part of the page it covers.',
  ChecklistCheckboxLayer:
    'Draws the checkboxes of checklists. `Editor` has it already; add it when you build an editor without `Editor`.',
  CodeBlockControls:
    'Draws the header of every code block. `Editor` has it already; add it when you build an editor without `Editor`.',
};

export const zh: Record<string, string> = {
  SlashMenuPopover:
    '不带样子的斜杠菜单。显示在斜杠旁边或屏幕中间，里面怎么排都能用方向键移动，焦点留在正文。`--slash-menu-height` 和 `--slash-menu-width` 是能用的空间。',
  'SlashMenuPopover.placement': '在斜杠旁边，还是屏幕中间。',
  'SlashMenuPopover.onStep':
    '按左右方向键、旁边又没有选项时运行，右是 1，左是 -1。可以用来切换分类。',
  SlashMenuPlacement: '斜杠菜单在哪里打开。',
  useSlashMenu: '打开着的斜杠菜单：选项、输入的字和操作。',
  SlashMenuState: '菜单的状态，以及能做什么。',
  'SlashMenuState.query': '斜杠后面打的字。',
  'SlashMenuState.items': '符合的选项，按菜单里的顺序。',
  'SlashMenuState.groups': '同样的选项，按种类分组，附小标题。',
  'SlashMenuState.recent': '在这个页面上用过的，最近的在前。',
  'SlashMenuState.active': '高亮的选项。',
  'SlashMenuState.select': '用这个选项替换斜杠和后面的字。',
  'SlashMenuState.close': '关掉菜单，打的字留着。',
  SlashMenuItem: '斜杠菜单里的一项。',
  'SlashMenuItem.id': '块的 id，比如 `h2`；或者插入项，比如 `table`。',
  'SlashMenuItem.label': '名字，跟随编辑器的语言。',
  'SlashMenuItem.hint': 'Markdown 写法或尺寸，比如 `##`，可能为空。',
  'SlashMenuItem.group': '属于哪一组。',
  SlashMenuSection: '带小标题的一组选项。',
  'SlashMenuSection.label': '小标题。',
  'SlashMenuSection.labelClassName': '小标题的样式类。',
  SlashMenuGroup: '同一类的选项。',
  'SlashMenuGroup.id': '哪一类。',
  'SlashMenuGroup.label': '小标题，跟随编辑器的语言。',
  'SlashMenuGroup.items': '这一类的选项。',
  SlashMenuGroupId: '选项的种类。',
  SlashMenuList: '装选项的地方。预览和分类列表放在它外面。',
  SlashMenuOption:
    '一个选项，高亮的那个带 `data-active`。同一项可以出现两次，比如在「最近」和它自己的组里。',
  'SlashMenuOption.item': '代表哪一项。',
  SlashMenu: '不用 `Editor`、自己搭编辑器时的斜杠菜单。',
  'SlashMenu.children': '换成你自己的面板。',
  useDocumentOutline:
    '文档的标题，以及正在看哪一个。在 `Editor` 里面不用传参数，在外面要传 `onEditorReady` 给的实例。',
  DocumentOutline: '标题列表，以及正在看哪一个。',
  'DocumentOutline.entries': '按文档顺序排的标题。',
  'DocumentOutline.activeKey': '屏幕最上面那一节的 key。',
  'DocumentOutline.goTo': '滚动到某个标题，光标放在它前面。',
  OutlineEntry: '一个标题。',
  'OutlineEntry.key': '交给 `goTo`。',
  'OutlineEntry.level': '几级标题。',
  'OutlineEntry.text': '标题文字。',
  EditorPanel:
    '放在 `Editor` 里面的你自己的面板。F6 在正文和面板之间切换，Esc 回到正文。',
  'EditorPanel.side': '放在正文的哪一边，`float` 是浮在上面。',
  'EditorPanel.aria-label': '给读屏软件的名字。',
  'EditorPanel.onClose': '按 Esc 时运行，之后焦点回到正文。',
  EditorPanelSide:
    '面板的位置：正文上面或下面一行、旁边一栏，或者用 `className` 自己定位、浮在正文上面。',
  EditorOverlayScope:
    '里面所有选中文字工具条和斜杠菜单的共同设置，复制来的样式就不用再传属性。',
  'EditorOverlayScope.comments': '选中文字时可以写评论，`Editor` 会设置它。',
  'EditorOverlayScope.commentAuthor':
    '新评论署的名字。不写就是「你」，跟随编辑器的语言。',
  'EditorOverlayScope.keepOpen': '失去焦点、滚动页面时也不关，用来做展示。',
  'EditorOverlayScope.container': '画在这个元素里面，而不是整个页面的最外层。',
  'EditorOverlayScope.recentBlocks':
    '还没用过菜单时，「最近」里先放哪些块，比如上次保存的。',
  'EditorOverlayScope.children': '覆盖页面的哪一部分。',
  ChecklistCheckboxLayer:
    '画待办列表的复选框。`Editor` 里已经有了，不用 `Editor`、自己搭编辑器时才要加。',
  CodeBlockControls:
    '画每个代码块上面那一条。`Editor` 里已经有了，不用 `Editor`、自己搭编辑器时才要加。',
};

export const defaults: Record<string, string> = {
  'SlashMenuPopover.onStep': '',
  'SlashMenuSection.labelClassName': '',
  'SlashMenu.children': '',
  'EditorPanel.onClose': '',
  'EditorOverlayScope.comments': 'false',
  'EditorOverlayScope.commentAuthor': '',
  'EditorOverlayScope.keepOpen': 'false',
  'EditorOverlayScope.container': '',
  'EditorOverlayScope.recentBlocks': '[]',
};
