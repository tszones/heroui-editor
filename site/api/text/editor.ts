export const en: Record<string, string> = {
  Editor:
    'The editor with its toolbar, menus and shortcuts. Everything else on these pages works inside it or on the instance it gives you.',
  'Editor.contentClassName': 'Classes for the text area.',
  'Editor.toolbar':
    'The full toolbar, the short one (`compact`), none, or your own element.',
  'Editor.commentAuthor':
    'Name on new comments. Without it, “You” in the language of the editor.',
  'Editor.locale':
    'Language tag such as `de` for dates, text direction and dictation. Defaults to the language of the HeroUI app around it.',
  'Editor.mentions': 'People that `@` suggests.',
  'Editor.completions': 'Phrases to suggest after two letters.',
  'Editor.emoji': 'Suggest emoji after `:` and offer the emoji picker.',
  'Editor.equations': 'Offer equations in the insert menus.',
  'Editor.readOnly': 'Show the document without letting anyone change it.',
  'Editor.placeholder':
    'Text shown while the document is empty. Without it, the one from `messages`.',
  'Editor.onChange':
    'Runs after each change with the document, ready to store as JSON.',
  EditorChangeDetails:
    'The second argument of `onChange`: text and counts of the same document.',
  'EditorStatusBar.maxLength':
    'Shows the count next to this limit, in red once it is passed.',
  DocumentStats: 'Counts of the current document.',
  'DocumentStats.words': 'Words.',
  'DocumentStats.characters': 'Characters.',
  'useSelectionState.selection': 'What is selected.',
  'useSelectionState.canUndo': 'There is a step to undo.',
  'useSelectionState.canRedo': 'There is a step to redo.',
  SelectionState: 'The block and formats at the selection.',
  'SelectionState.kind': 'What kind of thing is selected.',
  'SelectionState.linkUrl': 'Address of the link at the caret.',
  'SelectionState.alignment':
    'Alignment of the block, or null when nobody set one.',
  'SelectionState.indent': 'Indent level, starting at 0.',
  'SelectionState.codeLanguage': 'Language of the code block at the caret.',
  'SelectionState.tableCellKey': 'Key of the table cell at the caret.',
  'EditorControlState.selection': 'What is selected.',
  'EditorControlState.canUndo': 'There is a step to undo.',
  'EditorControlState.canRedo': 'There is a step to redo.',
  'EditorControlState.editable': 'False in a read-only document.',
  useEditorEditable: 'True while the document can be changed.',
  EditorCanvas: 'Background of the text area.',
  ToolbarPosition: 'Which side of the text the toolbar is on.',
  'EditorChangeDetails.words':
    'Words. Chinese, Japanese and Korean count by character.',
  'EditorChangeDetails.characters': 'Characters, spaces included.',
  EditorInstanceOptions: 'For hooks and panels used outside `Editor`.',
};

export const zh: Record<string, string> = {
  Editor:
    '带工具栏、菜单和快捷键的编辑器。这几页里的其他东西，要么放在它里面，要么作用在它给你的实例上。',
  'Editor.contentClassName': '正文区域的样式类。',
  'Editor.canvas':
    '正文的底色。默认跟随主题的 `--background`；想要卡片的样子用 `surface`，想透出后面的背景用 `transparent`。',
  'Editor.variants':
    '表格、选区工具栏、标题和斜杠菜单的样子。没写的保持默认，颜色跟随主题。',
  'Editor.toolbar':
    '完整工具栏、精简工具栏（`compact`）、不要工具栏，或者换成你自己的。',
  'Editor.toolbarPosition': '工具栏放在正文上面还是下面。',
  'Editor.slashMenu':
    '默认的斜杠菜单、关掉，或者换成你自己的（一般用 `TriggerMenuPopover` 搭）。每次打开菜单时才挂载。',
  'Editor.selectionToolbar':
    '选区工具栏：默认的、关掉，或者换成你自己的（一般用 `SelectionToolbar` 搭）。',
  'Editor.findPanel':
    '默认的查找条、关掉查找，或者换成你自己的（一般用 `FindPanel` 搭）。',
  'Editor.comments': '选中文字时可以写评论。',
  'Editor.commentAuthor': '新评论署的名字。不写就是“你”，跟随编辑器的语言。',
  'Editor.locale':
    '语言代码，比如 `zh-CN`，影响日期、文字方向和听写。不写就用外层 HeroUI 应用的语言。',
  'Editor.dictation': '提供浏览器自带的语音输入。用户点了才开始。',
  'Editor.statusBar': '在正文下面显示字数。',
  'Editor.maxLength': '提示字数上限，超出后不会截断。',
  'Editor.textPatterns': '高亮 #话题 和 [占位文字]，内容本身不变。',
  'Editor.contextMenu': '右键点一个块时出现操作菜单。',
  'Editor.mentions': '输入 `@` 时可选的人。',
  'Editor.completions': '常用短语，打两个字母后就会提示。',
  'Editor.emoji': '输入 `:` 时提示表情，并提供表情选择器。',
  'Editor.extendedNodes':
    '你的程序只能保存标准的块和你自己的节点时，设成 false。',
  'Editor.embeds':
    '可以插入视频和网页预览，在空行粘贴网址也会变成预览。YouTube 直接加载，Figma 和 X 点了才加载。',
  'Editor.equations': '插入菜单里提供公式。',
  'Editor.blockHandle': '鼠标移到块上时，左侧出现插入和拖动的把手。',
  'Editor.blockSelection':
    '按 Esc 或在正文旁边拖动，可以选中整块，一起移动、转换或删除。',
  'Editor.tableHoverActions':
    '鼠标移到表格上或正在编辑时，显示增删行列的按钮。',
  'Editor.codeBlockWrap': '代码太长时自动换行。设成 false 就横向滚动。',
  'Editor.blockStyles':
    '每种块可以选的样子，第一个是默认。可以从源码注册表复制，也可以用自带的 `gridTable` 和 `plainCode`。没写的块只有一种样子；写成空列表就只提供开关。对象在多次渲染之间要保持同一个。',
  'Editor.readOnly': '只能看，不能改。',
  'Editor.uploadImage':
    '把图片存到你自己的地方。有了它，才能选文件、粘贴和拖入图片。',
  'Editor.placeholder':
    '文档为空时显示的文字。不写就用界面文字里的提示，会跟着语言变。',
  'Editor.formats':
    "能用的格式，比如 `['bold', 'italic', 'link']`。没列出来的会从工具栏、菜单和快捷键里消失，粘贴的文字也不带它；合并单元格、宽度（`tableLayout`）和图片宽度（`imageLayout`）也算在内。已保存文档里的格式保持不变。只在挂载时读取。存 Markdown 时展开 `markdownOnly`。",
  'Editor.blocks':
    "可以新建的块，比如 `['bullet', 'quote', 'code']`。菜单里只有这些，打字或粘贴出其他的块都会变成普通文字。正文始终可用，文档里已有的块不受影响。不写就都能用，打开时读取一次。",
  'Editor.seed': '文档为空、又没有给 `defaultValue` 时，用它写入初始内容。',
  'Editor.nodes':
    '你自己的节点。数组要保持同一个，每次都新建会让编辑器重来。你的图片节点会替换自带的那个。',
  'Editor.messages': '替换界面文字。没写的保持英文，中文直接用 `zhCN`。',
  'Editor.children':
    '放在编辑器里面的组件，里面可以用 `useLexicalComposerContext`。',
  'Editor.onChange': '每次改动后运行，参数是文档，可以直接存成 JSON。',
  'Editor.onEditorReady': '编辑器建好后，把实例交给你。',
  EditorChangeDetails: '`onChange` 的第二个参数：同一份文档的纯文字和字数。',
  'EditorChangeDetails.text': '纯文字，包含还没处理的修改建议。',
  'EditorChangeDetails.isEmpty':
    '没有内容，或只有一个空段落。图片这类没有文字的块也算内容。',
  ImageUploader:
    '把图片存到哪由你决定，返回它的地址。知道传了多少，就用 0 到 1 的数字调用 `onProgress`。',
  EditorStatusBar: '实时字数，放在 `Editor` 里面。',
  'EditorStatusBar.maxLength': '把字符数和上限一起显示，超出后变红。',
  useDocumentStats: '实时字数，用来做状态栏或字数限制。',
  DocumentStats: '当前文档的字数。',
  'DocumentStats.words': '词数。',
  'DocumentStats.characters': '字符数。',
  useSelectionState: '选区现在的状态，选区变化时会重新渲染，适合做按钮。',
  'useSelectionState.selection': '选中的是什么。',
  'useSelectionState.canUndo': '可以撤销。',
  'useSelectionState.canRedo': '可以重做。',
  SelectionState: '选区所在的块和格式。',
  'SelectionState.block': '选中的第一个块是什么类型。',
  'SelectionState.blockMixed': '选中了几种不同类型的块。',
  'SelectionState.singleBlock': '选区没有超出一个块。',
  'SelectionState.kind': '选中的是哪类东西。',
  'SelectionState.linkUrl': '光标处链接的地址。',
  'SelectionState.alignment': '所在块的对齐方式，没设置过就是 null。',
  'SelectionState.indent': '缩进层级，从 0 开始。',
  'SelectionState.codeLanguage': '光标所在代码块的语言。',
  'SelectionState.tableCellKey': '光标所在单元格的 key。',
  SelectionKind:
    '选中的是什么：`cells` 是几个单元格，`node` 是图片或嵌入内容，`code` 是代码块里的文字。',
  useEditorSelector:
    '只在你选的那个值变化时重新渲染。返回数字、字符串这类简单值；要返回对象就给 `isEqual`，否则会不停渲染。',
  EditorControlState: '工具栏需要的状态，`useEditorSelector` 从这里取值。',
  'EditorControlState.selection': '选中的是什么。',
  'EditorControlState.canUndo': '可以撤销。',
  'EditorControlState.canRedo': '可以重做。',
  'EditorControlState.editable': '只读时为 false。',
  useEditorEditable: '文档可以修改时为 true。',
  EditorCanvas: '正文区域的底色。',
  ToolbarPosition: '工具栏在正文的哪一边。',
  ToolbarVariant: '`full` 是完整的自带工具栏，`compact` 是精简版。',
  'Editor.aria-label': '正文区域给读屏软件的名字。',
  'Editor.defaultValue':
    '一开始的内容：`onChange` 给的对象或 JSON 字符串，也可以是 Markdown。只读一次，换文档时给 `Editor` 换一个 `key`。',
  'EditorChangeDetails.words': '词数，中文、日文和韩文按字数算。',
  'EditorChangeDetails.characters': '字符数，包含空格。',
  'DocumentStats.isEmpty': '只有一个空行时为 true。有图片或表格就不算空。',
  EditorInstanceOptions:
    '在 `Editor` 外面用 hook 或面板时，告诉它是哪个编辑器。',
  'EditorInstanceOptions.editor':
    '`onEditorReady` 给的实例。还没拿到时传 `null`，当作空文档。',
};

export const defaults: Record<string, string> = {
  'Editor.contentClassName': '',
  'Editor.canvas': "'background'",
  'Editor.variants': 'defaultEditorVariants',
  'Editor.toolbarPosition': "'top'",
  'Editor.findPanel': 'true',
  'Editor.comments': 'false',
  'Editor.commentAuthor': '',
  'Editor.locale': '',
  'Editor.maxLength': '',
  'Editor.textPatterns': 'false',
  'Editor.contextMenu': 'false',
  'Editor.mentions': '',
  'Editor.completions': '',
  'Editor.equations': 'true',
  'Editor.blockSelection': 'blockHandle',
  'Editor.blocks': '',
  'Editor.formats': '',
  'Editor.placeholder': '',
  'Editor.blockStyles': '',
  'Editor.uploadImage': '',
  'Editor.seed': '',
  'Editor.nodes': '',
  'Editor.messages': '',
  'Editor.children': '',
  'Editor.onChange': '',
  'Editor.onEditorReady': '',
  'EditorStatusBar.maxLength': '',
  'Editor.aria-label': "'Document'",
  'Editor.defaultValue': '',
  'EditorInstanceOptions.editor': '',
};
