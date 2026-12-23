export const en: Record<string, string> = {
  BlockOptions: 'What `defineBlock` takes.',
  'BlockOptions.toText':
    'The block as text, for plain-text export, search and word counts. Required without `content`; with it, only the text next to what the writer typed, such as a title in `data`.',
  'BlockDefinition.toText':
    'The block as text, for plain-text export, search and word counts.',
  BlockViewProps: 'What the `View` of a block gets.',
  'BlockViewProps.data': 'The fields of this block.',
  BlockSettingsProps: 'What the `Settings` of a block get.',
  'BlockSettingsProps.data': 'The fields of this block.',
  'BlockSettingsProps.update': 'Changes some fields.',
  'BlockDefinition.kind': 'Tells the entries of `extensions` apart.',
  CommandOptions: 'What `defineCommand` takes.',
  NodeBlockDefinition: 'A block to pass to `Editor` in `extensions`.',
  'NodeBlockOptions.icon':
    'Any icon from lucide-react, or a component that takes `className`.',
  'NodeBlockOptions.keywords': 'More words that find it in the slash menu.',
  'TriggerOptions.allowedPrefixes':
    'Characters that may stand before the trigger. Without it, a space or `(`; `null` allows any.',
  TriggerItem: 'One row of the menu that a trigger opens.',
  'TriggerItem.title': 'The text of the row.',
  'TriggerItem.description': 'A second, quieter line.',
  'TriggerItem.icon':
    'Any icon from lucide-react, or a component that takes `className`.',
  TriggerOptions: 'What `defineTrigger` takes.',
  'CommandButtons.place': 'Whose buttons to show.',
  'EmbedRemoveButton.blockKey': 'The link preview it removes.',
  'EmbedRemoveButton.className': 'Classes of the button.',
  'TriggerMenus.triggers': 'Results of `defineTrigger`.',
};

export const zh: Record<string, string> = {
  defineBlock:
    '在一个地方写好一种块。结果放进 `extensions`，斜杠菜单、工具栏、块手柄、复制粘贴、HTML、Markdown 和 `DocumentReader` 里就都有它。',
  BlockOptions: '交给 `defineBlock` 的内容。',
  BlockDefinition:
    '一种块，放进 `Editor` 和 `DocumentReader` 的 `extensions`。',
  'BlockDefinition.kind': '用来区分 `extensions` 里的各种东西。',
  BlockGroup: '块列在斜杠菜单的哪一组。',
  'BlockBase.type': '会存进文档，有文档用了就别再改。例如 `poll`。',
  'BlockBase.label':
    "菜单里的名字。写一段文字，或者每种语言各写一个：`{ en: 'Poll', 'zh-CN': '投票' }`。",
  'BlockBase.icon': 'lucide-react 里的图标，或者能收 `className` 的组件。',
  'BlockBase.data':
    '新块的字段，类型从这些值推出来。只看值看不出类型时写明白，比如 `[] as Option[]` 或 `null as string | null`。',
  'BlockBase.View': '块的样子，写的人和读的人看到的都是它。',
  'BlockBase.Settings': '块的选项，点块的一角，在弹出的小窗里显示。',
  'BlockBase.keywords': '在斜杠菜单里还能用哪些词找到它。',
  'BlockBase.hint': '菜单那一行末尾的小字。',
  'BlockBase.group': '列在斜杠菜单的哪一组。',
  'BlockBase.isHidden': '不放进菜单，留给只由代码插入的块。',
  'BlockBase.className': '最外层元素的样式类。不写就用块之间的默认间距。',
  'BlockBase.toHtml':
    '导出 HTML 时用的内容。那里不能交互，所以不能用 hook 和事件。`children` 放在正文该在的位置。不写就用 `toText`。',
  'BlockBase.fromHtml': '读取别处来的 HTML。返回 null 表示不处理这个元素。',
  'BlockBase.fromText':
    '哪种写法的一行会变成这个块：打完按空格或回车、粘贴、导入 Markdown 时都算。返回 null 表示保留原来的文字。',
  'BlockBase.toMarkdown':
    '写成一行 `fromText` 读得懂的 Markdown。不写就存成 `::type{"field":"value"}`，读回来一模一样。带 `content` 的块会拿到 Markdown 格式的正文，可以返回好几行。',
  'BlockBase.upgrade': '把旧版本存下的字段换成现在的字段。',
  'ContentBlock.content':
    '作者能在块里写什么：`text` 是一段文字，`blocks` 可以有段落、列表等等，`items` 是同一种条目排在一起。不写就没有可以打字的地方。',
  'ContentBlock.placeholder': '还没写字时显示的提示。',
  'ContentBlock.toText':
    '块的纯文本，导出文字、搜索和数字数时用。没有 `content` 的块必须写；有的话只写正文以外的文字，比如 `data` 里的标题。',
  BlockViewProps: '块的 `View` 拿到的内容。',
  'BlockViewProps.data': '这个块的字段。',
  'BlockViewProps.update':
    '改几个字段，一步就能撤销。连着快速改几次，算作一步。',
  'BlockViewProps.remove': '把这个块从文档里删掉。',
  'BlockViewProps.isEditable':
    '能不能编辑。只读的编辑器和 `DocumentReader` 里是 false。',
  'BlockViewProps.isSelected': '选中的是不是这个块本身，而不是周围的文字。',
  'BlockViewProps.children': '写字的地方。写了 `content` 才有。',
  BlockSettingsProps: '块的 `Settings` 拿到的内容。',
  'BlockSettingsProps.data': '这个块的字段。',
  'BlockSettingsProps.update': '改几个字段。',

  defineCommand: '菜单项、工具栏按钮和快捷键，点哪个都运行同一段代码。',
  CommandOptions: '交给 `defineCommand` 的内容。',
  CommandDefinition: '一个命令，放进 `Editor` 的 `extensions`。',
  CommandPlace:
    '命令出现在哪里。`menu` 是斜杠菜单和“插入”菜单，`toolbar` 是工具栏，`selection` 是选区工具栏。',
  'CommandOptions.id': '用小写字母、数字和短横线，例如 `insert-date`。',
  'CommandOptions.label':
    "一段文字，或者每种语言各写一个：`{ en: 'Date', 'zh-CN': '日期' }`。",
  'CommandOptions.icon': 'lucide-react 里的图标，或者能收 `className` 的组件。',
  'CommandOptions.run': '选了这个命令时运行，可以是异步的。',
  'CommandOptions.shortcut':
    '例如 `Mod+Shift+D`。`Mod` 在 Mac 上是 Command，其他系统是 Control。菜单和按钮提示里会显示。',
  'CommandOptions.places': '放在哪些地方。写 `[]` 就只留快捷键。',
  'CommandOptions.accept':
    '能处理哪些文件，写法和文件输入框一样：`.csv,image/*`。写了以后，选这个命令会先让人选文件；把文件拖进编辑器或粘贴进来也会运行它。',
  'CommandOptions.keywords': '在斜杠菜单里还能用哪些词找到它。',
  'CommandOptions.group': '列在斜杠菜单的哪一组。',
  CommandContext: '命令能做的事。每次调用都能一步撤销，`await` 之后也能用。',
  'CommandContext.insertText': '在光标处写字，选中的文字会被替换。',
  'CommandContext.insertBlock': '在光标处插入一个 `extensions` 里的块。',
  'CommandContext.insertDocument':
    '在光标处插入一份保存过的文档；编辑器是空的，就填进整篇。收 `onChange` 给出的 JSON，也可以是它的字符串。',
  'CommandContext.notice':
    '在窗口底部告诉写作的人一句话：正在做什么，或者哪里出错了。传 `null` 就收起来，新的一句会换掉上一句。',
  'CommandContext.files':
    '选中、拖进来或粘贴进来的文件。没写 `accept` 就是空的。',
  'CommandContext.selectedText': '选中的文字，没有就是空字符串。',
  'CommandContext.editor': 'Lexical 编辑器，做其他事情时用。',

  defineTrigger: '写作时输入某几个字符，就打开你自己的菜单。',
  TriggerOptions: '交给 `defineTrigger` 的内容。',
  TriggerDefinition: '一个触发菜单，放进 `Editor` 的 `extensions`。',
  'TriggerOptions.trigger': '打开菜单的字符，例如 `{{` 或 `#`。',
  'TriggerOptions.label': '菜单的名字，读屏软件会念。',
  'TriggerOptions.items': '按触发字符后面输入的字，返回要列出的内容。',
  'TriggerOptions.startOfLine': '只在行首生效。',
  'TriggerOptions.allowSpaces': '输入空格后菜单不关。',
  'TriggerOptions.allowedPrefixes':
    '触发字符前面可以是哪些字符。不写就是空格或 `(`，`null` 表示不限。',
  'TriggerOptions.renderItem': '自己画一行。焦点和按键仍由菜单处理。',
  'TriggerOptions.emptyContent': '`items` 什么都没返回时显示的内容。',
  TriggerItem: '触发菜单里的一行。',
  'TriggerItem.title': '这一行的文字。',
  'TriggerItem.description': '下面一行较淡的小字。',
  'TriggerItem.icon': 'lucide-react 里的图标，或者能收 `className` 的组件。',
  'TriggerItem.run': '选中时运行。这时触发字符和后面输入的字已经去掉。',

  EditorExtension:
    '`Editor` 的 `extensions` 能收的东西。`DocumentReader` 只用其中的块。',
  defineNodeBlock: '把一个 Lexical 节点类放进菜单、Markdown 和块手柄。',
  NodeBlockOptions:
    '用自己的 Lexical 节点类做的块，编辑器自带的块就是这样写的。做新块用 `defineBlock` 就行，不用写类。',
  NodeBlockDefinition: '一种块，放进 `Editor` 的 `extensions`。',
  'NodeBlockOptions.type': '在菜单和 `messages` 里的 id，例如 `callout`。',
  'NodeBlockOptions.label': '一段文字，或者每种语言各写一个。',
  'NodeBlockOptions.icon':
    'lucide-react 里的图标，或者能收 `className` 的组件。',
  'NodeBlockOptions.hint': '菜单那一行末尾的小字，例如 `---`。',
  'NodeBlockOptions.keywords': '在斜杠菜单里还能用哪些词找到它。',
  'NodeBlockOptions.group': '列在斜杠菜单的哪一组。',
  'NodeBlockOptions.isHidden': '编辑器认识它，但不放进菜单。',
  'NodeBlockOptions.nodes': '先写块本身的节点类，再写只会出现在它里面的。',
  'NodeBlockOptions.create':
    '返回一个空的块，给菜单用。插入前要先问点什么的块就不写。',
  'NodeBlockOptions.matches': '几种块共用一个类时用它区分，比如各级标题。',
  'NodeBlockOptions.convert': '把选中的文字变成这种块。不写就插入一个新的。',
  'NodeBlockOptions.command': '和 `convert` 效果相同的 Lexical 命令。',
  'NodeBlockOptions.markdown': '输入、粘贴、导入和导出 Markdown 的规则。',
  'NodeBlockOptions.register': '登记按键和命令，返回清理用的函数。',

  CommandButtons:
    '`extensions` 里那些命令的按钮。自带的工具栏已经有了，自己搭工具栏时把它放进去。',
  'CommandButtons.place': '显示哪一处的命令：工具栏的，还是选中文字时的。',
  EmbedRemoveButton: '删掉一个链接预览。只读的文档里不显示。',
  'EmbedRemoveButton.blockKey': '要删掉的链接预览。',
  'EmbedRemoveButton.provider': '读屏软件会念的服务名，例如 YouTube。',
  'EmbedRemoveButton.className': '按钮的样式类。',

  'Editor.extensions':
    '`defineBlock`、`defineCommand` 和 `defineTrigger` 的结果。数组要写在组件外面，因为换一个新数组就会重建编辑器。',
  'ReaderOptions.extensions':
    '用 `defineBlock` 做的块，和给 `Editor` 的是同一个数组。',
  'ExcerptOptions.extensions':
    '用 `defineBlock` 做的块，这样它们的文字也算进去。',
  TriggerMenus:
    '不用 `Editor`、自己搭编辑器时，用它显示 `defineTrigger` 做的菜单。用 `Editor` 时放进 `extensions`。',
  'TriggerMenus.triggers':
    '`defineTrigger` 的结果。数组写在组件外面，不要每次渲染都换新的。',
};

export const defaults: Record<string, string> = {
  'Editor.extensions': '[]',
  'ReaderOptions.extensions': '[]',
  'ExcerptOptions.extensions': '[]',
  'BlockBase.Settings': '',
  'BlockBase.keywords': '',
  'BlockBase.hint': '',
  'BlockBase.group': "'insert'",
  'BlockBase.isHidden': 'false',
  'BlockBase.className': '',
  'BlockBase.toHtml': '',
  'BlockBase.fromHtml': '',
  'BlockBase.fromText': '',
  'BlockBase.toMarkdown': '',
  'BlockBase.upgrade': '',
  'ContentBlock.content': "'none'",
  'ContentBlock.placeholder': '',
  'ContentBlock.toText': '',
  'BlockViewProps.children': '',
  'CommandOptions.shortcut': '',
  'CommandOptions.places': "['menu']",
  'CommandOptions.accept': '',
  'CommandOptions.keywords': '',
  'CommandOptions.group': "'insert'",
  'TriggerItem.description': '',
  'TriggerItem.icon': '',
  'TriggerOptions.allowedPrefixes': '',
  'TriggerOptions.emptyContent': 'messages.writing.noResults',
  'TriggerOptions.renderItem': '',
  'NodeBlockOptions.hint': '',
  'NodeBlockOptions.keywords': '',
  'NodeBlockOptions.group': "'insert'",
  'NodeBlockOptions.isHidden': 'false',
  'NodeBlockOptions.create': '',
  'NodeBlockOptions.matches': '',
  'NodeBlockOptions.convert': '',
  'NodeBlockOptions.command': '',
  'NodeBlockOptions.markdown': '',
  'NodeBlockOptions.register': '',
  'EmbedRemoveButton.className': '',
};
