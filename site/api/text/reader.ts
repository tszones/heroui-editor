export const en: Record<string, string> = {
  EmailOptions: 'What goes below the text of a mail.',
  'EmailOptions.quote': 'The mail that gets answered.',
  'EmailQuote.text': 'Its text, without formatting.',
  'DocumentReader.document':
    'The saved document, as an object or as JSON text.',
  'ReaderOptions.className': 'Classes for the element around the document.',
  'ReaderOptions.dir': 'Text direction.',
  'ReaderOptions.messages': 'Replaces the few texts the reader shows.',
  ReaderOptions:
    'Everything `DocumentReader` takes besides the document. `renderDocumentHtml` takes the same.',
  ReaderBlockProps: 'What your own block receives.',
  'ReaderBlockProps.children': 'The blocks and text inside it.',
  'ReaderNode.type': 'Name of the node, such as `image`.',
  'ReaderNode.children': 'Nodes inside it.',
  'CodeToken.text': 'The code itself.',
  ReaderFeatures: 'What `loadReaderFeatures` found and loaded.',
  ReaderDiagramProps: 'What a component that draws diagrams receives.',
  'ReaderDiagramProps.source': 'Mermaid text.',
  'ReaderDiagramProps.label': 'Name for screen readers.',
  'ReaderDiagramProps.errorLabel': 'Shown when the text is not valid.',
  'ReaderMessages.code': 'The copy button on code blocks.',
  'ReaderMessages.commands': 'Plain text and diagrams.',
  'ReaderMessages.writing': 'The load button of embeds, and ratings.',
  'ReaderMessages.table': 'Name of tables for screen readers.',
  'ReaderMessages.blockStyles':
    'The line in place of a block of yours that failed.',
  'ReaderMessages.image': 'The large view of pictures.',
  'ReaderMessages.footnote': 'Footnotes and the links back to their marks.',
  'ReaderLightboxProps.alt': 'What the picture shows.',
  'ReaderLightboxProps.labels': 'Names of the buttons.',
  'ReaderLightboxProps.children': 'The picture as it stands in the text.',
  ExcerptOptions: 'Options of `documentExcerpt`.',
  'ExcerptOptions.pending':
    'Suggestions still open: the proposed text (`final`) or the old text (`baseline`).',
  DocumentReadingStats: 'Counts and reading time.',
  'DocumentReadingStats.words': 'Words.',
  'DocumentReadingStats.characters': 'Characters.',
  PendingExportMode:
    'Suggestions still open: the proposed text (`final`) or the old text (`baseline`).',
  DocumentOutlineEntry: 'One heading.',
  'DocumentOutlineEntry.level': 'Level of the heading.',
  'DocumentOutlineEntry.text': 'Its text.',
};

export const zh: Record<string, string> = {
  renderEmailHtml:
    '一封邮件的正文，放进发信服务的 `html`。不需要 React，也不靠样式表，因为邮箱会把样式表去掉。',
  renderEmailText:
    '和 `renderEmailHtml` 同一封邮件的纯文字版，给不显示 HTML 的邮箱。',
  EmailOptions: '正文下面放什么。',
  'EmailOptions.signature': '签名，几行纯文字。',
  'EmailOptions.quote': '要回复的那封邮件。',
  EmailQuote: '要回复的那封邮件。',
  'EmailQuote.intro': '原文上面的一行，比如“5 月 3 日，Aiko 写道：”。',
  'EmailQuote.text': '原文，不带格式。',
  'EmailQuote.html': '有它时代替 `text` 发出去。邮箱显示时会自己清理。',
  DocumentReader:
    '不用编辑器就能显示保存的文档。在服务器、React 服务器组件和浏览器里都能用，内容损坏了也不会报错。',
  'DocumentReader.document': '保存的文档，对象或 JSON 文字都行。',
  'ReaderOptions.components':
    '按节点类型换成你自己的块，编辑器不认识的类型也可以。',
  'ReaderOptions.className': '包住整篇文档的元素的样式类。',
  'ReaderOptions.lang': '文字的语言，影响断词和读屏软件。',
  'ReaderOptions.dir': '文字方向。',
  'ReaderOptions.variants':
    '和编辑器的 `variants` 一样。需要引入 `heroui-editor/reader.css`。',
  'ReaderOptions.messages': '替换阅读时会出现的几处文字。',
  'ReaderOptions.idPrefix': '加在标题锚点前面。一页显示好几篇文档时要设置。',
  'ReaderOptions.pending':
    '还没处理的修改建议：显示改后的文字（`final`）还是原来的（`baseline`）。',
  'ReaderOptions.embeds':
    '加载 YouTube 预览，Figma 和 X 点了才加载。不开就只显示链接。',
  'ReaderOptions.codeBlockWrap': '代码太长时自动换行，和编辑器的同名属性一样。',
  'ReaderFeatures.highlight':
    '给保存时没有颜色的代码上色，用 `heroui-editor/reader/code`。',
  'ReaderFeatures.math':
    '画公式，写错的公式返回 null，用 `heroui-editor/reader/math`。',
  'ReaderFeatures.diagram':
    '画 Mermaid 图，用 `heroui-editor/reader/mermaid`。',
  'ReaderFeatures.lightbox':
    '点图片放大看，用 `heroui-editor/reader/lightbox`。',
  ReaderInput: '能显示的内容：文档对象、它的 JSON 文字，或者还没有内容。',
  ReaderBlockProps: '你自己的块收到的参数。',
  'ReaderBlockProps.node': '保存的节点，评论和修改建议已经处理好。',
  'ReaderBlockProps.original': '本来会显示的样子，可以包一层，也可以不用。',
  'ReaderBlockProps.children': '里面的块和文字。',
  'ReaderBlockProps.id': '标题的锚点，和 `documentOutline` 给的一样。',
  ReaderNode: '一个保存的节点。字段来自存储，用之前先判断类型。',
  'ReaderNode.type': '节点的名字，比如 `image`。',
  'ReaderNode.children': '里面的节点。',
  loadReaderFeatures:
    '只加载这篇文档用得到的：有公式才加载 KaTeX，有图才加载 Mermaid，代码没有颜色才加载 Prism。结果直接展开到 `DocumentReader` 上，普通文章什么也不加载。',
  ReaderFeatures: '`loadReaderFeatures` 找到并加载的功能。',
  highlightCode: '按编辑器的方式给代码上色，不认识的语言返回 null。',
  CodeToken: '上好色的一小段代码，拼起来就是原来的代码。',
  'CodeToken.text': '这一段的文字。',
  'CodeToken.type': 'Prism 的类别，比如 `keyword`。',
  renderMath: '把 LaTeX 变成 MathML，限制和编辑器一样，服务器上也能用。',
  MermaidDiagram: '在浏览器里画图，显示在源码下面。',
  'MermaidDiagram.source': 'Mermaid 文字。',
  'MermaidDiagram.label': '给读屏软件的名字。',
  'MermaidDiagram.errorLabel': '写错时显示的文字。',
  ReaderDiagramProps: '画图的组件收到的参数。',
  'ReaderDiagramProps.source': 'Mermaid 文字。',
  'ReaderDiagramProps.label': '给读屏软件的名字。',
  'ReaderDiagramProps.errorLabel': '写错时显示的文字。',
  ImageLightbox: '放大看文档里的图片，能一张接一张地翻。',
  ReaderLightboxProps: '包住每一张没有链接的图片。',
  'ReaderLightboxProps.alt': '图片里是什么。',
  'ReaderLightboxProps.labels': '几个按钮的名字。',
  'ReaderLightboxProps.children': '正文里的那张图片。',
  ReaderMessages: '分组和编辑器的 `messages` 一样，一份翻译两边都能用。',
  'ReaderMessages.code': '代码块的复制按钮。',
  'ReaderMessages.commands': '纯文字和图。',
  'ReaderMessages.writing': '嵌入内容的加载按钮，和评分。',
  'ReaderMessages.table': '表格给读屏软件的名字。',
  'ReaderMessages.blockStyles': '你自己的块出错时显示的那一行。',
  'ReaderMessages.image': '看大图时的几个按钮。',
  'ReaderMessages.footnote': '脚注和跳回正文标记的链接。',
  renderDocumentHtml:
    '同样的内容，输出成 HTML 文字，用在订阅源、邮件和静态文件里。',
  ReaderOptions:
    '`DocumentReader` 除了文档以外的属性，`renderDocumentHtml` 也用同样这些。',
  documentExcerpt:
    '文档开头的一段纯文字，做卡片和分享说明用。标题、代码、表格和嵌入内容会跳过。',
  ExcerptOptions: '`documentExcerpt` 的选项。',
  'ExcerptOptions.length': '最多多少个字，不算省略号。',
  'ExcerptOptions.pending':
    '还没处理的修改建议：用改后的文字（`final`）还是原来的（`baseline`）。',
  documentStats:
    '字数和阅读时间，字数和编辑器状态栏一致。中日韩文字按每分钟 400 字算，其他按每分钟 230 词算。',
  DocumentReadingStats: '字数和阅读时间。',
  'DocumentReadingStats.minutes': '整数分钟，有字的文档至少 1 分钟。',
  'DocumentReadingStats.words': '词数。',
  'DocumentReadingStats.characters': '字符数。',
  PendingExportMode:
    '还没处理的修改建议：用改后的文字（`final`）还是原来的（`baseline`）。',
  documentOutline: '文档最外层的标题，和编辑器的标题菜单一致。',
  DocumentOutlineEntry: '一个标题。',
  'DocumentOutlineEntry.id': '页面上这个标题的 `id`，用 `#` 加它就能链接过去。',
  'DocumentOutlineEntry.level': '几级标题。',
  'DocumentOutlineEntry.text': '标题文字。',
  'DocumentReadingStats.isEmpty':
    '只有一个空行时为 true。有图片或表格就不算空。',
};

export const defaults: Record<string, string> = {
  'ReaderOptions.components': '',
  'ReaderOptions.lang': '',
  'ReaderOptions.dir': '',
  'ReaderOptions.variants': '',
  'ReaderOptions.messages': '',
  'ReaderOptions.idPrefix': "''",
  'ReaderOptions.pending': "'final'",
  'ReaderOptions.embeds': 'false',
  'ReaderOptions.codeBlockWrap': 'true',
  'ReaderFeatures.highlight': '',
  'ReaderFeatures.math': '',
  'ReaderFeatures.diagram': '',
  'ReaderFeatures.lightbox': '',
  'ExcerptOptions.pending': "'final'",
};
