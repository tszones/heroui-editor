export const en: Record<string, string> = {
  'ContentBlock.content':
    'What people write in the block. `text` is one paragraph, `blocks` has paragraphs, lists and more, `items` has rows of one kind. Without it there is nowhere to type.',
  'ContentBlock.item':
    'For `items`: what one item is. A block with `text` or `blocks`, made with `defineBlock`. It needs no place of its own in `extensions`.',
  BlockToolbarProps:
    'What the `Toolbar` of a block gets, a part of `BlockViewProps`.',
  BlockHtmlProps: 'What `toHtml` of a block gets. Nothing in it reacts.',
  'BlockParts.title': 'The first line.',
  'BlockChoice.value': 'The option that is pressed.',
  'BlockChoice.options': 'The buttons, in this order.',
  'BlockChoice.onChange': 'Runs with the option somebody pressed.',
  BlockChoiceOption: 'One button of a `BlockChoice`.',
  'BlockChoiceOption.value': 'What `onChange` gets.',
  'BlockChoiceOption.label': 'The name of the button, for screen readers.',
  'BlockTextButton.label': 'The word on the button.',
  'BlockTextButton.onPress': 'Runs when somebody presses it.',
  'ContentBlock.start':
    'For `items`: what a new block starts with, one entry for each item. Without it there is one empty item.',
  'ContentBlock.max': 'For `items`: the most items a block can have.',
};

export const zh: Record<string, string> = {
  'BlockBase.Toolbar':
    '光标在块里时，出现在块上方的按钮。条目的按钮在条目下方。',
  'ContentBlock.title':
    '`content` 是 `blocks` 时用：第一行是标题，空着时显示这句。在标题里按回车，光标到下面的正文。',
  'ContentBlock.contentClassName':
    '正文外面那个元素的样式类，比如让条目排成网格。',
  'ContentBlock.item':
    '`content` 是 `items` 时用：一条是什么。同样用 `defineBlock` 写，`content` 是 `text` 或 `blocks`。不用另外放进 `extensions`。',
  'BlockPlace.index': '条目才有：它是第几条，从 0 开始。',
  'BlockPlace.count': '一共有几条。条目和外面的块都能拿到。',
  'BlockPlace.parentData': '条目才有：外面那个块的字段。',
  'BlockViewProps.addItem': '在光标所在的条目后面加一条，没有就加在最后。',
  'BlockViewProps.parts':
    '有 `title` 的块在只读时才有：标题和其余内容分开给，可以放进 `<details>`。它和 `children` 只显示一个。',
  BlockToolbarProps:
    '块的 `Toolbar` 拿到的内容，是 `BlockViewProps` 的一部分。',
  BlockHtmlProps: '块的 `toHtml` 拿到的内容，里面没有能交互的东西。',
  BlockParts: '有 `title` 的块，文字分成两部分。',
  'BlockParts.title': '第一行。',
  'BlockParts.body': '其余内容。只有标题时没有。',
  BlockChoice:
    '放在 `Toolbar` 里的一排图标按钮，按下其中一个，比如选款式或对齐。',
  'BlockChoice.label': '这一排选的是什么，读屏软件会念。',
  'BlockChoice.value': '按下的是哪一个。',
  'BlockChoice.options': '有哪些按钮，按这个顺序排。',
  'BlockChoice.onChange': '点了另一个时运行，参数是它的 `value`。',
  BlockChoiceOption: '`BlockChoice` 里的一个按钮。',
  'BlockChoiceOption.value': '交给 `onChange` 的值。',
  'BlockChoiceOption.label': '按钮的名字，读屏软件会念。',
  'BlockTextButton.label': '按钮上的字。',
  'BlockTextButton.onPress': '点了以后运行。',
  'BlockTextButton.isPending': '显示还在进行，这时点了没反应。',
  'BlockTextButton.isDanger': '按钮上的字在说出了什么错时用。',
  'ContentBlock.start':
    '`content` 是 `items` 时用：新块一开始有哪些条目，一条写一项。不写就是一条空的。',
  'ContentBlock.max': '`content` 是 `items` 时用：最多几条。',
};

export const defaults: Record<string, string> = {};
