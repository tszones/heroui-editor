export const en: Record<string, string> = {
  $getListNumbering: 'How a list counts. Call it inside `editor.read`.',
  $setListNumbering: 'Changes how a list counts, inside `editor.update`.',
  setListNumbering: 'Changes how a list counts.',
  ListNumbering: 'Numbers, letters or Roman numerals.',
  ListNumberingChange: 'What to change. Fields left out stay as they are.',
  ListNumberingInfo: 'How a list counts.',
  'ListNumberingInfo.style': 'Numbers, letters or Roman numerals.',
  'ListNumberingInfo.start': 'The first number.',
};

export const zh: Record<string, string> = {
  setListNumbering: '改一个列表的编号。',
  openListNumbering:
    '打开一个列表的「编号设置」。编辑器不显示它时返回 `false`，比如只读的时候。',
  $getListNumbering: '一个列表怎么编号，在 `editor.read` 里用。',
  $setListNumbering: '改一个列表的编号，在 `editor.update` 里用。',
  ListNumbering: '数字、字母或罗马数字。',
  ListNumberingChange: '要改什么，没写的保持原样。',
  ListNumberingInfo: '一个列表怎么编号。',
  'ListNumberingInfo.style': '数字、字母或罗马数字。',
  'ListNumberingInfo.start': '从几开始。',
  'ListNumberingInfo.continued': '是不是接着上一个编号列表往下数。',
  'ListNumberingInfo.canContinue': '前面有没有能接着数的编号列表。',
};

export const defaults: Record<string, string> = {};
