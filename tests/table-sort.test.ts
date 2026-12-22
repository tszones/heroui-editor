import { expect, test } from 'bun:test';
import { type LexicalEditor, UNDO_COMMAND } from 'lexical';
import { editTable } from '../src/table-edit.ts';
import { readTableFacts } from '../src/table-facts.ts';
import { sortTexts } from '../src/table-sort-values.ts';
import {
  cellKeys,
  createTableEditor,
  readTable,
  selectCells,
  writeTable,
} from './support/table-kit.ts';

const sorted = (texts: string[], locale = 'en-US', descending = false) =>
  sortTexts(texts, descending, locale).map((index) => texts[index]);

test('numbers sort by value, however they are written', () => {
  expect(sorted(['10', '9', '1,200', '-3', '(50)', '0.5', '30%'])).toEqual([
    '(50)',
    '-3',
    '30%',
    '0.5',
    '9',
    '10',
    '1,200',
  ]);
  expect(sorted(['¥1,200.50', '¥99', '¥1,200.05'])).toEqual([
    '¥99',
    '¥1,200.05',
    '¥1,200.50',
  ]);
  expect(sorted(['12345678901234567891', '12345678901234567890'])).toEqual([
    '12345678901234567890',
    '12345678901234567891',
  ]);
});

test('dates sort by day in the usual ways to write them', () => {
  const inOrder = [
    '2025-12-31',
    '2026/1/5',
    '2026年1月12日',
    'Feb 3, 2026',
    '3 March 2026',
    'Sept 9, 2026',
    '2026-10-01 08:30',
    '2026-10-01T14:05:00Z',
    'Dec 2026',
  ];
  expect(sorted([...inOrder].reverse())).toEqual(inOrder);
  expect(sorted(['12月2日', '2月10日', '2月9日'], 'zh-CN')).toEqual([
    '2月9日',
    '2月10日',
    '12月2日',
  ]);
  expect(sorted(['2:15 pm', '11:00', '9:05', '12:10 am'])).toEqual([
    '12:10 am',
    '9:05',
    '11:00',
    '2:15 pm',
  ]);
});

test('a day over 12 or the language tells days from months', () => {
  const texts = ['02/01/2026', '01/03/2026'];
  expect(sorted(texts, 'en-US')).toEqual(['01/03/2026', '02/01/2026']);
  expect(sorted(texts, 'en-GB')).toEqual(['02/01/2026', '01/03/2026']);
  expect(sorted([...texts, '25/01/2026'], 'en-US')).toEqual([
    '02/01/2026',
    '25/01/2026',
    '01/03/2026',
  ]);
});

test('text follows the language, and numbers inside it count', () => {
  expect(sorted(['Item 10', 'item 2', 'Item 1'])).toEqual([
    'Item 1',
    'item 2',
    'Item 10',
  ]);
  expect(sorted(['张伟', '李娜', '陈杰'], 'zh-CN')).toEqual([
    '陈杰',
    '李娜',
    '张伟',
  ]);
  expect(sorted(['May be', 'Mars 2', 'Decor 12'])).toEqual([
    'Decor 12',
    'Mars 2',
    'May be',
  ]);
});

test('empty cells come last both ways, and equal ones keep their order', () => {
  expect(sortTexts(['b', '', 'a', ' ', 'B'], false, 'en')).toEqual([
    2, 0, 4, 1, 3,
  ]);
  expect(sortTexts(['b', '', 'a', ' ', 'B'], true, 'en')).toEqual([
    0, 4, 2, 1, 3,
  ]);
  expect(sorted(['x', '3', '2026-01-01'], 'en', true)).toEqual([
    'x',
    '2026-01-01',
    '3',
  ]);
});

const rows = [
  ['Name', 'Amount', 'Due'],
  ['Rent', '1,200', '2026-03-01'],
  ['Books', '80', '2026-01-15'],
  ['Travel', '', ''],
  ['Food', '450', '2026-02-10'],
];

/** An update waits for the next read. */
function read(editor: LexicalEditor) {
  editor.read(() => {});
  return readTable(editor);
}
const names = (editor: LexicalEditor) => read(editor).map(([name]) => name);

test('a column sorts whole rows below the header, as one undo step', () => {
  const editor = createTableEditor();
  writeTable(editor, rows, { headerRow: true });
  const [, amount, due] = cellKeys(editor);
  editTable(editor, amount, 'sortAscending');
  expect(read(editor)).toEqual([rows[0], rows[2], rows[4], rows[1], rows[3]]);
  editTable(editor, due, 'sortDescending');
  expect(names(editor)).toEqual(['Name', 'Rent', 'Food', 'Books', 'Travel']);
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  expect(names(editor)).toEqual(['Name', 'Books', 'Food', 'Rent', 'Travel']);
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  expect(read(editor)).toEqual(rows);
});

test('rows that share a merged cell move together', () => {
  const editor = createTableEditor();
  writeTable(editor, [['1x2:b', '3'], ['1'], ['a', '9'], ['c', '2']]);
  const keys = cellKeys(editor);
  editTable(editor, keys[0], 'sortAscending');
  expect(read(editor)).toEqual([['a', '9'], ['1x2:b', '3'], ['1'], ['c', '2']]);
  editTable(editor, keys[1], 'sortDescending');
  expect(read(editor)).toEqual([['a', '9'], ['1x2:b', '3'], ['1'], ['c', '2']]);
});

test('a selected column stays selected', () => {
  const editor = createTableEditor();
  writeTable(editor, rows, { headerRow: true });
  const keys = cellKeys(editor);
  selectCells(editor, keys[1], keys[13]);
  editTable(editor, keys[1], 'sortAscending');
  editor.read(() => {});
  const facts = readTableFacts(editor, keys[1]);
  expect(facts?.rows).toEqual({ first: 0, last: 4 });
  expect(facts?.columns).toEqual({ first: 1, last: 1 });
});

test('sorting is offered for one column with rows to sort', () => {
  const editor = createTableEditor();
  writeTable(editor, rows, { headerRow: true });
  const keys = cellKeys(editor);
  const can = () => readTableFacts(editor, keys[0])?.can.has('sortAscending');
  expect(can()).toBe(true);
  selectCells(editor, keys[0], keys[1]);
  expect(can()).toBe(false);
  const single = createTableEditor();
  writeTable(single, rows.slice(0, 2), { headerRow: true });
  const [key] = cellKeys(single);
  expect(readTableFacts(single, key)?.can.has('sortAscending')).toBe(false);
});
