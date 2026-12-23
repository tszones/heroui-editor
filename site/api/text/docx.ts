export const en: Record<string, string> = {
  WordFilesOptions: 'Settings for `wordFiles`.',
  DocxInput: 'The file, or its bytes.',
  DocxResult: 'What `fromDocx` returns.',
  DocxNote: 'One kind of content that was removed or changed.',
  'DocxNote.feature': 'What kind of content it is about.',
  DocxOptions: 'Settings for `fromDocx`.',
  DocxErrorCode: 'Why a Word document could not be read.',
  openZip:
    'Reads the list of files in an archive. The files themselves are only read when you ask for them.',
  ZipEntry: 'A file or folder in an archive.',
  ZipErrorCode: 'Why an archive could not be read.',
};

export const zh: Record<string, string> = {
  wordFiles:
    '在编辑器里打开 Word 文档：从菜单里选，或者拖进来、粘贴进来。读取文件的代码等到第一个文件才下载。',
  WordFilesOptions: '`wordFiles` 的设置。',
  'WordFilesOptions.changes':
    '修订变成什么。默认 `accept`，按全部接受来读；`suggest` 把每处修订变成可以接受或拒绝的建议。',
  'WordFilesOptions.resolveUrl': '改写链接的地址。不返回内容就保持原样。',
  'WordFilesOptions.maxSize': '文件解压后最多多少字节，默认 256 MB。',
  'WordFilesOptions.uploadImage':
    '保存图片。不传就用编辑器的 `uploadImage`；编辑器也没有，图片就存在文档里。',
  'WordFilesOptions.onOpen':
    '文件加进来之后调用，比如用来显示 `result.notes`。',
  'WordFilesOptions.onError':
    '文件打不开时调用，这时已经告诉写作的人原因了。你自己的函数出错也会传到这里。',
  fromDocx:
    '把 Word 文档（.docx）变成编辑器的文档，浏览器和服务器上都能用。它只读这个文件：不加载外部图片，不运行宏。读不了时抛出 `DocxError`。',
  DocxInput: '文件，或者它的字节。',
  DocxOptions: '`fromDocx` 的设置。',
  'DocxOptions.changes':
    '修订变成什么。默认 `accept`，按全部接受来读；`suggest` 把每处修订变成可以接受或拒绝的建议。',
  'DocxOptions.uploadImage':
    '保存图片并返回地址，和编辑器用的是同一个函数。不传时图片存在文档里。',
  'DocxOptions.resolveUrl': '改写链接的地址。不返回内容就保持原样。',
  'DocxOptions.maxSize': '文件解压后最多多少字节，默认 256 MB。',
  'DocxOptions.signal': '中途停止读取。',
  DocxResult: '`fromDocx` 的返回值。',
  'DocxResult.state': '传给 `defaultValue`，或者直接保存。',
  'DocxResult.notes': '去掉或改变了的内容。没有就是空的。',
  DocxNote: '一种被去掉或改变的内容。',
  'DocxNote.feature': '是哪一类内容。',
  'DocxNote.result':
    '`removed`：新文档里没有了。`changed`：还在，换了一种形式。',
  'DocxNote.value': '文件里原来的内容，比如页眉上的字。',
  'DocxNote.at': '出现的位置，比如 `block 12` 或 `footnote 3`，每处一条。',
  'DocxNote.message': '写进日志用的一句英文。',
  DocxFeature: '这条记录说的是哪一类内容。名字不会变，脚本可以按它筛选。',
  DocxError: '文件读不了时抛出。想用自己的说法，就按 `code` 判断。',
  DocxErrorCode: 'Word 文档读不了的原因。',
  openZip: '读出压缩包里有哪些文件。文件内容等你要的时候才读。',
  ZipReader: '打开的压缩包。',
  'ZipReader.files': '所有文件和文件夹，按压缩包里的顺序。',
  'ZipReader.read':
    '解压一个文件。没有这个名字的文件时返回 null，名字区分大小写。',
  ZipLimits: '压缩包可能来自任何人，所以每一项都有上限。',
  'ZipLimits.maxFiles': '最多多少个文件，默认 10,000。',
  'ZipLimits.maxSize': '你读的所有文件解压后一共最多多少字节，默认 256 MB。',
  'ZipLimits.maxFileSize':
    '单个文件解压后最多多少字节，默认和 `maxSize` 一样。',
  ZipEntry: '压缩包里的一个文件或文件夹。',
  'ZipEntry.name':
    '在压缩包里的路径，文件夹之间用 `/` 隔开，文件夹本身以 `/` 结尾。它可以是任何文字，包括 `../a`，不要直接当作磁盘上的路径用。',
  'ZipEntry.size': '解压后的字节数。',
  ZipError: '压缩包读不了时抛出，按 `code` 判断原因。',
  ZipErrorCode: '压缩包读不了的原因。',
};

export const defaults: Record<string, string> = {};
