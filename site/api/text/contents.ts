export const en: Record<string, string> = {
  ContentsOptions: 'What `defineContents` takes.',
  ContentsViewProps: 'What `View` of a table of contents gets.',
  'ContentsViewProps.linkTo': 'What to spread on the `<a>` of an entry.',
  'ContentsEntry.level': 'Level of the heading.',
  'ContentsEntry.text': 'Words of the heading.',
  'ContentsLink.href': 'Address of the section.',
  'ContentsLink.aria-current': 'Set for the section on the screen.',
  'ContentsLink.onClick':
    'In the editor it moves the caret there; in the reader it marks the choice.',
  ContentsDefinition:
    'A table of contents to pass to `Editor` and `DocumentReader` in `extensions`.',
  'ContentsDefinition.contents': 'For the editor and the reader.',
  'ContentsDefinition.rule': 'For Markdown.',
};

export const zh: Record<string, string> = {
  defineContents:
    '会自己更新的目录：放进 `extensions` 的一种块，列出文档的标题，标题变了它也跟着变。',
  ContentsOptions: '交给 `defineContents` 的内容。',
  'ContentsOptions.View': '目录的样子，编辑和阅读时都用它。',
  'ContentsOptions.isNumbered':
    '返回 true 时，Markdown 和导出的 HTML 里是带编号的列表。',
  ContentsViewProps: '目录的 `View` 拿到的内容。',
  'ContentsViewProps.entries':
    '文档的标题，每次改动都会更新。开头只有一个一级标题时，它是题目，不在里面。',
  'ContentsViewProps.activeId': '屏幕最上面那一节的 `id`。',
  'ContentsViewProps.linkTo': '展开到这一条的 `<a>` 上。',
  ContentsEntry: '目录里的一条。',
  'ContentsEntry.id': '页面上这个标题的 `id`。',
  'ContentsEntry.level': '标题的级别。',
  'ContentsEntry.text': '标题的文字。',
  'ContentsEntry.depth': '上面套着几层标题，从 0 数起。',
  'ContentsEntry.number': '在文档里的编号：`2`、`2.1`。',
  ContentsLink: '指向一节的链接要用的属性，展开到 `<a>` 上。',
  'ContentsLink.href': '这一节的地址。',
  'ContentsLink.aria-current': '屏幕上正在看的那一节才有。',
  'ContentsLink.onClick': '在编辑器里把光标移过去；阅读时只记住选了哪一节。',
  ContentsDefinition:
    '一份目录，放进 `Editor` 和 `DocumentReader` 的 `extensions`。',
  'ContentsDefinition.contents': '编辑器和只读显示自己用。',
  'ContentsDefinition.read': '`DocumentReader` 自己用。',
  'ContentsDefinition.rule': '转成 Markdown 和读回来时用。',
  searchSections:
    '文档里含有这些字的标题，可以直接当链接的目标；不写字就列出全部。标题改名后，指向它的链接仍然有效。',
};

export const defaults: Record<string, string> = {
  'ContentsOptions.isNumbered': '',
  'ContentsLink.onClick': '',
};
