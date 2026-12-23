export const en: Record<string, string> = {
  'BlockDefinition.item': 'The kind of its items, made with `defineBlock`.',
  'BlockOptions.item': 'The kind of its items, made with `defineBlock`.',
  'BlockDefinition.start': 'Items of a new block. One empty item without it.',
  'BlockOptions.start': 'Items of a new block. One empty item without it.',
  'BlockDefinition.max': 'The most items it takes.',
  'BlockOptions.max': 'The most items it takes.',
  BlockTextButtonProps: 'The props of `BlockTextButton`.',
  'BlockTextButtonProps.label': 'The word on the button.',
  'BlockTextButtonProps.icon':
    'Any icon from lucide-react, or a component that takes `className`.',
  'BlockTextButtonProps.onPress': 'Runs when the button is pressed.',
  'BlockChoiceOption.icon':
    'Any icon from lucide-react, or a component that takes `className`.',
  BlockGrid:
    'A small table of texts in a block, for example the numbers of a chart. Rows can be pasted from a spreadsheet.',
  'BlockGrid.onChange': 'Gets all rows after every change.',
  'BlockGrid.maxRows': 'The most rows it grows to.',
  FilePicker: 'What `useFilePicker` returns.',
  'ImageAction.label': 'The word on the button.',
  'ImageAltField.value': 'The alt text now.',
  'ImageAltField.onChange': 'Gets the text on every key.',
  'ImageSourceField.value': 'The address now, or an empty text.',
  'ImageSourceField.onChange': 'Gets a complete address, or an empty text.',
  imageSource:
    'The address of a picture without spaces around it, or null when it is unsafe or incomplete.',
};

export const zh: Record<string, string> = {
  'BlockBase.isBlank':
    '给条目用：字段是这些值、又没写字时，算不算空的。空的条目读者看不到，也不计入 `count`。不写就看字段是不是还和新条目一样。',
  'BlockOptions.item': '条目是哪一种块，也用 `defineBlock` 写。',
  'BlockDefinition.item': '条目是哪一种块，也用 `defineBlock` 写。',
  'BlockOptions.start': '新块里一开始有哪些条目。不写就是一个空条目。',
  'BlockDefinition.start': '新块里一开始有哪些条目。不写就是一个空条目。',
  'BlockOptions.max': '最多几条。',
  'BlockDefinition.max': '最多几条。',
  BlockItemStart: '新块里一开始就有的一个条目。',
  'BlockItemStart.text':
    "第一行的文字，例如 `{ en: 'Pros', 'zh-CN': '优点' }`。",
  'BlockItemStart.data': '和条目默认 `data` 不一样的字段。',
  'BlockPlace.itemsData': '给外面的块：每一条的字段，按顺序排列。',
  'BlockViewProps.addItems':
    '一次加几条并带上字段，例如每个选中的文件一条。光标所在的条目还空着时，会被它们替换。',
  BlockTextButton: '自己的块的小工具条里带字的按钮，例如「添加步骤」。',
  BlockTextButtonProps: '`BlockTextButton` 的属性。',
  'BlockTextButtonProps.label': '按钮上的字。',
  'BlockTextButtonProps.icon':
    'lucide-react 里的图标，或者能收 `className` 的组件。',
  'BlockTextButtonProps.onPress': '按下时运行。',
  'BlockTextButtonProps.isPending': '还在处理，这时按不了。',
  'BlockTextButtonProps.isDanger': '按钮上的字说的是出了什么错时用。',
  'BlockChoiceOption.icon':
    'lucide-react 里的图标，或者能收 `className` 的组件。',
  BlockGrid:
    '块里的小表格，格子里是文字，例如图表的数字。可以从表格软件粘贴几行。',
  'BlockGrid.label': '这些数字是什么，读屏软件会念。',
  'BlockGrid.cells': '一行行的文字。第一行和第一列是名字。',
  'BlockGrid.onChange': '每次改动后拿到所有行。',
  'BlockGrid.maxRows': '最多几行。',
  'BlockGrid.maxColumns': '最多几列，名字那一列也算。',
  FilePicker: '`useFilePicker` 返回的内容。',
  'FilePicker.status': '上一次选的文件没传成功时是 `failed`。',
  'FilePicker.pick': '打开选文件的窗口。要在按下按钮时直接调用。',
  useFilePicker:
    '给自己的块选一个文件，例如录音，用编辑器的 `uploadFile` 保存。没有 `uploadFile` 或在 `DocumentReader` 里时是 undefined。',
  ImageAction: '带图片的块在 `Toolbar` 里选文件的按钮。',
  'ImageAction.label': '按钮上的字。',
  'ImageAction.onDone': '拿到每个选中文件的地址。',
  'ImageAction.onPress': '编辑器没有 `uploadImage` 时，按下改为运行它。',
  ImageAltField: '图片的替代文字，放在块的 `Toolbar` 里。',
  'ImageAltField.value': '现在的替代文字。',
  'ImageAltField.onChange': '每次按键后拿到文字。',
  ImageField:
    '在自己的块里要一张图：填地址，编辑器有 `uploadImage` 时也能选文件。回车后接着写块里的文字。',
  'ImageField.onDone': '拿到填的一个地址，或者每个选中文件的地址。',
  ImageSourceField:
    '一张图的地址，放在块的 `Toolbar` 里；编辑器有 `uploadImage` 时旁边多一个选文件的按钮。回车或离开输入框后生效，清空就去掉图片。',
  'ImageSourceField.value': '现在的地址，没有就是空字符串。',
  'ImageSourceField.onChange': '拿到一个完整的地址，或空字符串。',
  imageSource: '去掉首尾空格的图片地址；不安全或不完整时是 null。',
};

export const defaults: Record<string, string> = {
  'BlockGrid.maxRows': '50',
  'BlockGrid.maxColumns': '4',
  'BlockTextButton.isPending': 'false',
  'BlockTextButton.isDanger': 'false',
};
