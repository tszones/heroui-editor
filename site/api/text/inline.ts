export const en: Record<string, string> = {
  InlineOptions: 'What `defineInline` takes.',
  InlineViewProps: 'What `View` of something in a sentence gets.',
  'InlineViewProps.data': 'The fields of this one.',
  InlineControlProps: 'What its `Control` gets.',
  InlinePanelProps: 'What its `Panel` gets.',
  'InlineDefinition.kind': 'Tells the entries of `extensions` apart.',
};

export const zh: Record<string, string> = {
  defineInline:
    '写好一种放在句子里的小件，比如状态、日期。结果放进 `extensions`，斜杠菜单、复制粘贴、HTML、Markdown 和 `DocumentReader` 里就都有它。',
  InlineOptions: '交给 `defineInline` 的内容。',
  InlineDefinition:
    '一种放在句子里的小件，放进 `Editor` 和 `DocumentReader` 的 `extensions`。',
  'InlineDefinition.kind': '用来区分 `extensions` 里的各种东西。',
  'InlineDefinition.attach': '编辑器自己用。',
  'InlineDefinition.read': '`DocumentReader` 自己用。',
  'InlineOptions.type': '会存进文档，有文档用了就别再改。例如 `status`。',
  'InlineOptions.label':
    "菜单里的名字，读屏软件也会念。每种语言各写一个：`{ en: 'Status', 'zh-CN': '状态' }`。",
  'InlineOptions.icon': 'lucide-react 里的图标，或者能收 `className` 的组件。',
  'InlineOptions.data': '有哪些字段，新插入时是什么值。类型从这些值推出来。',
  'InlineOptions.start': '插入时才知道的字段，比如今天的日期。',
  'InlineOptions.toText':
    '在纯文字、Markdown 和别的软件里写成什么。它和文档一起保存，没传 `extensions` 的页面也看得懂。',
  'InlineOptions.fromText':
    '从 `toText` 写出的文字读回字段。有了它，Markdown 会很短：`:status[Done]`。',
  'InlineOptions.toName': '读屏软件在名字后面念什么。不写就用 `toText`。',
  'InlineOptions.View': '大家看到的样子。它在一行文字里，只能用 `<span>`。',
  'InlineOptions.Control': '编辑时代替 `View`，不开面板就能改。',
  'InlineOptions.Panel': '点一下打开，或者选中后按回车打开。',
  'InlineOptions.suggest': '输入 `@` 后和 `mentions` 里的人一起列出。',
  'InlineOptions.keywords': '在斜杠菜单里还能用哪些词找到它。',
  'InlineOptions.group': '列在斜杠菜单的哪一组。',
  'InlineOptions.isHidden': '不放进菜单。文档和 `insertInline` 照样能用。',
  'InlineOptions.upgrade': '把旧版本存下的字段换成现在的字段。',
  InlineViewProps: '小件的 `View` 拿到的内容。',
  'InlineViewProps.data': '这一个的字段。',
  'InlineViewProps.lang': '编辑器的语言，或者 `DocumentReader` 的 `lang`。',
  InlineControlProps: '小件的 `Control` 拿到的内容。',
  'InlineControlProps.update': '改几个字段，每次调用都能一步撤销。',
  'InlineControlProps.open': '打开面板。',
  InlinePanelProps: '小件的 `Panel` 拿到的内容。',
  'InlinePanelProps.others': '文档里其他同类小件的字段，按先后排列。',
  'InlinePanelProps.remove': '把它从句子里删掉。',
  'InlinePanelProps.close': '关上面板，光标回到它后面。',
  insertInline:
    '在光标处放一个用 `defineInline` 做的小件，给你自己的按钮或命令用。光标停在它后面。`data` 里写和新插入时不同的字段。',
};

export const defaults: Record<string, string> = {
  'InlineOptions.start': '',
  'InlineOptions.fromText': '',
  'InlineOptions.toName': '',
  'InlineOptions.Control': '',
  'InlineOptions.Panel': '',
  'InlineOptions.suggest': '',
  'InlineOptions.keywords': '',
  'InlineOptions.group': "'insert'",
  'InlineOptions.isHidden': 'false',
  'InlineOptions.upgrade': '',
};
