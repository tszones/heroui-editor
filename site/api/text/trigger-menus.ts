export const en: Record<string, string> = {
  'MentionTarget.name': 'Shown in the menu and, after an `@`, in the text.',
  MentionSearch:
    'Finds people for the typed name, at once or from your server.',
  'MentionMenu.search': 'Finds the matches for the typed name.',
  'MentionMenu.children': 'Your menu, given the matches and what one can do.',
  MentionMenuState: 'What a mention menu gets.',
  TriggerMenuState: 'What a menu that opens while typing gets.',
  'TriggerMenuState.items': 'Matches, in the order your search returned them.',
  'TriggerMenuState.isLoading': 'True until your search has answered.',
  'EmojiMenu.children': 'Your picker, given the emoji and what one can do.',
  EmojiItem: 'One emoji.',
  'EmojiItem.group': 'What kind it is.',
  EmojiMenuState: 'What an emoji picker gets.',
  EmojiGroup: 'Emoji of one kind.',
  'EmojiGroup.id': 'Which kind, or `recent`.',
  'EmojiGroup.label': 'Heading, in the language of the editor.',
  'EmojiGroup.items': 'The emoji.',
  TriggerMenuPopover:
    'The menu without a look, for mentions, emoji and slash commands. It sits where one types and moves the highlight through the options in any layout. The text keeps focus.',
  'TriggerMenuPopover.placement':
    'At the caret, in the middle of the screen, or along its bottom edge.',
  'TriggerMenuSection.label': 'The heading.',
  'TriggerMenuOption.item': 'The item it stands for.',
  ToolbarSeparator:
    'A line between groups. It goes together with the groups beside it.',
};

export const zh: Record<string, string> = {
  MentionTarget: '可以提到的人、页面或别的东西。',
  'MentionTarget.id': '和名字一起存进文档。',
  'MentionTarget.name': '显示在菜单里，选中后以 `@名字` 写进正文。',
  'MentionTarget.detail': '第二行文字，比如职位。',
  'MentionTarget.image': '头像地址。',
  'MentionTarget.group': '属于哪一类，菜单可以按它分组。',
  MentionSearch: '按打的名字找人，可以马上返回，也可以去问你的服务器。',
  TriggerMenuSearch:
    '按打的字找选项。`signal` 取消时，说明又打了字或菜单关了，可以停下。',
  MentionMenu: '打 `@` 和名字时打开的菜单。放在 `Editor` 里面。',
  'MentionMenu.search': '按打的名字找出符合的。',
  'MentionMenu.children': '你画的菜单，参数是找到的选项和能做的操作。',
  MentionMenuState: '提及菜单拿到的内容。',
  TriggerMenuState: '边打字边打开的菜单拿到的内容。',
  'TriggerMenuState.query': '触发符号后面打的字。',
  'TriggerMenuState.items': '符合的选项，顺序和你返回的一样。',
  'TriggerMenuState.active': '高亮的选项。',
  'TriggerMenuState.isLoading': '还在等你的搜索结果时为 true。',
  'TriggerMenuState.select': '用这个选项替换打的字。',
  'TriggerMenuState.close': '关掉菜单，打的字留着。',
  EmojiMenu: '打 `:` 和名字时打开的表情菜单。放在 `Editor` 里面。',
  'EmojiMenu.items': '换成你自己的一组表情。',
  'EmojiMenu.children': '你画的菜单，参数是表情和能做的操作。',
  EmojiItem: '一个表情。',
  'EmojiItem.id': '表情符号本身。',
  'EmojiItem.name': '短名字，也就是冒号后面打的字。',
  'EmojiItem.keywords': '还能用哪些词找到它，中文也行。',
  'EmojiItem.group': '属于哪一类。',
  EmojiMenuState: '表情菜单拿到的内容。',
  'EmojiMenuState.groups':
    '全部表情按类分组，最近用过的在最前。搜索时只有一组。',
  EmojiGroup: '同一类的表情。',
  'EmojiGroup.id': '哪一类，`recent` 是最近用过的。',
  'EmojiGroup.label': '小标题，跟随编辑器的语言。',
  'EmojiGroup.items': '这一类的表情。',
  TriggerMenuPopover:
    '不带样子的菜单，提及、表情和斜杠命令都能用。显示在打字的地方，里面怎么排都能用方向键移动，焦点留在正文。',
  'TriggerMenuPopover.placement': '在光标旁边、屏幕中间，还是贴着屏幕底边。',
  'TriggerMenuPopover.onStep':
    '按左右方向键、旁边又没有选项时运行，右是 1，左是 -1。可以用来切换分类。',
  TriggerMenuSection: '带小标题的一组选项。',
  'TriggerMenuSection.label': '小标题。',
  'TriggerMenuSection.labelClassName': '小标题的样式类。',
  TriggerMenuList: '装选项的地方。预览和分类列表放在它外面。',
  TriggerMenuOption:
    '一个选项，高亮的那个带 `data-active`。同一项可以出现两次，比如在“最近”和它自己的组里。',
  'TriggerMenuOption.item': '代表哪一项。',
  ToolbarRow:
    '一行工具栏，不会出现滚动条。用鼠标时，放不下的按钮收进最后的菜单；触屏时左右滑动，两边渐隐。',
  ToolbarItem: '放在一起的几个按钮：要么都在行里，要么都在菜单里。',
  'ToolbarItem.name': '在这一行里的名字，不能重复。',
  'ToolbarItem.priority':
    '放不下时，数字小的先收进菜单；一样大时，靠后的先收。',
  ToolbarSeparator: '两组之间的竖线。旁边的组收起来时，它也一起收起来。',
};

export const defaults: Record<string, string> = {
  'EmojiMenu.items': '',
  'TriggerMenuPopover.placement': "'caret'",
  'TriggerMenuPopover.onStep': '',
  'TriggerMenuSection.labelClassName': '',
  'ToolbarSeparator.className': '',
};
