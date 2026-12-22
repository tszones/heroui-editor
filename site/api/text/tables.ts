export const en: Record<string, string> = {
  CellStyle: 'The look of a cell. What you leave out stays as it is.',
  'CellStyle.align': '`start`, `center`, `end`, `left`, `right` or `justify`.',
  TableAction: 'What `editTable` can do.',
  'TableWidths.widths':
    'One width in px for each column, or `null` when nobody has set them.',
};

export const zh: Record<string, string> = {
  getSelectedCell:
    '光标所在的单元格，选中多个时是第一个。不在表格里返回 null。',
  setCellStyle: '改一个单元格的样子。它在选中的几格里时，这几格一起改。',
  CellStyle: '单元格的样子，没写的不变。',
  'CellStyle.align':
    '左右对齐：`start`、`center`、`end`、`left`、`right` 或 `justify`。',
  'CellStyle.verticalAlign': '上下对齐：`top`、`middle` 或 `bottom`。',
  'CellStyle.background': 'CSS 颜色，空字符串表示没有底色。',
  setTableWidths:
    '设置表格的列宽，`key` 可以是表格，也可以是里面任意一格。撤销一步就能还原，光标和滚动位置不变。',
  TableWidths: '保存的列宽（像素），以及表格是不是在最后一列结束。',
  'TableWidths.widths': '每一列的宽度（像素），没设过就是 `null`。',
  'TableWidths.fit': '为 false 时，表格占满正文宽度。',
  TableAction: '`editTable` 能做的事。',
};

export const defaults: Record<string, string> = {};
