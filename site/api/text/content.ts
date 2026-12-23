export const en: Record<string, string> = {
  exportHtml:
    'The document as HTML, for example for your CMS. For a page or an email use `renderDocumentHtml`.',
  exportMarkdown: 'The document as Markdown.',
  MarkdownExportOptions: 'What `exportMarkdown` takes.',
  MarkdownImportOptions: 'What `importMarkdown` takes.',
  ExportOptions: 'Options of the three export functions.',
  'ExportOptions.pending':
    'Suggestions still open: `final` exports the proposed text, `baseline` the old one.',
  importHtml:
    'Replaces the document with parsed HTML, for example from your CMS.',
  markdownTransformers:
    'The Markdown rules of the editor, for typing, import and export in an editor you build without `Editor`.',
  'QuillDelta.ops': 'The operations of the Quill document.',
  QuillOp: 'One operation of a Quill document.',
  'QuillOp.insert': 'Text, or an embed such as an image.',
  'QuillOp.attributes': 'Formats of that text.',
  MigrationNote: 'Something that could not be kept as it was.',
  'MigrationNote.feature': 'What it is about.',
  MigrationResult: 'The converted document and what changed on the way.',
  MigrationOptions: 'Your say in how addresses and embeds are converted.',
};

export const zh: Record<string, string> = {
  exportHtml:
    '把文档导出成 HTML，比如交给你的 CMS。做网页或邮件用 `renderDocumentHtml`。',
  exportMarkdown: '把文档导出成 Markdown。',
  exportEditedMarkdown:
    '给一份已经有的 Markdown 文件用：第二个参数传打开时的原文，返回改过之后的整份文件。没动过的块一个字都不变，空行、文件开头的设置、链接的地址行，还有编辑器不认识的写法也都留着；改过的列表、表格和段落只重写改过的那几行。',
  MarkdownImportOptions: '`importMarkdown` 的选项。',
  'MarkdownImportOptions.frontMatter':
    '文件开头两行 `---` 之间的设置默认会读成正文。传 `false` 就不读进来，`exportEditedMarkdown` 会把它们原样写回去。',
  exportText: '把文档导出成纯文字，块之间空一行，不带任何标记。',
  MarkdownExportOptions: '`exportMarkdown` 的选项。',
  'MarkdownExportOptions.images':
    'Markdown 写不了图片的宽度和位置。`html` 会把有宽度、位置、图注或链接的图片写成一行 `<figure>`，`importMarkdown` 能读回来，只能在浏览器里用。',
  ExportOptions: '上面三个导出函数的选项。',
  exportHtmlSource:
    '给人看、给人改的 HTML：一块一行，没有样式类。`importHtml` 读回来，和 `exportHtml` 的结果是同一篇文档。',
  'ExportOptions.prepare':
    '收到文档的副本，返回真正要导出的那份，比如把占位的变量换成内容。',
  'ExportOptions.pending':
    '还没处理的修改建议：`final` 导出改后的文字，`baseline` 导出原来的。',
  importHtml: '用一段 HTML 替换整个文档，比如从你的 CMS 来的内容。',
  importMarkdown: '用一段 Markdown 替换整个文档。',
  markdownTransformers:
    '编辑器用的 Markdown 规则。不用 `Editor`、自己搭编辑器时，输入、导入和导出都用它。',
  headingAnchors:
    '按顺序给出每个标题的锚点，重复的加 `-2`、`-3`。没有文字的标题得到 `undefined`，也要留在列表里，位置才对得上。',
  fromQuill:
    '转换 Quill 保存的文档。不需要浏览器、编辑器或 Quill 本身，在脚本和服务器里都能跑。',
  QuillDelta:
    'Quill 的文档：`quill.getContents()`、其中的 `ops`，或者它们的 JSON 文字。',
  'QuillDelta.ops': 'Quill 文档的操作列表。',
  QuillOp: 'Quill 文档里的一个操作。',
  'QuillOp.insert': '文字，或者图片这类嵌入内容。',
  'QuillOp.attributes': '这段文字的格式。',
  MigrationResult: '转换好的文档，以及过程中变了什么。',
  'MigrationResult.state': '交给 `defaultValue`，或者存起来。',
  'MigrationResult.notes': '去掉或改变的内容。都没变就是空的。',
  MigrationNote: '一处没法原样保留的内容。',
  'MigrationNote.feature': '和什么有关。',
  'MigrationNote.result':
    '`removed` 是新文档里没有了，`changed` 是还在，但换了形式。',
  'MigrationNote.value': '完整的原始值，去掉了也能找回来。',
  'MigrationNote.at': '在旧文档里的位置，出现几次就有几个。',
  'MigrationNote.message': '一句英文说明，可以写进日志。',
  MigrationFeature: '说明和什么有关。名字不会变，脚本可以按它筛选。',
  MigrationReason: '发生了什么，比如 `color removed`。',
  MigrationOptions: '地址和嵌入内容怎么转换，由你决定。',
  'MigrationOptions.resolveUrl':
    '检查地址之前先改写它，比如把图片换到新的存储。不返回就保持原样。',
  'MigrationOptions.convertEmbed':
    '自定义的嵌入内容变成什么：文字，或者你注册的节点。不返回就按默认处理。',
};

export const defaults: Record<string, string> = {
  'ExportOptions.pending': "'final'",
  'ExportOptions.prepare': '',
  'MarkdownExportOptions.images': "'markdown'",
};
