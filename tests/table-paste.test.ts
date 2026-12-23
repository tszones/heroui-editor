import { expect, test } from 'bun:test';
import { $isTableSelection } from '@lexical/table';
import {
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isElementNode,
  type LexicalEditor,
  type LexicalNode,
  PASTE_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { $selectedCellsText } from '../src/copy-cells.ts';
import { $insertPastedNodes } from '../src/paste-commands.ts';
import { registerTablePaste } from '../src/table-paste.ts';
import { readCells, writeCells } from '../src/table-text.ts';
import { createRandom } from './support/random-document.ts';
import {
  $createTable,
  type CellSource,
  cellKeys,
  createTableEditor,
  readTable,
  savedTable,
  selectCells,
  tableProblem,
  writeTable,
} from './support/table-kit.ts';

type Rows = readonly (readonly CellSource[])[];

const target: Rows = [
  ['A', 'B', 'C'],
  ['a1', 'b1', 'c1'],
  ['a2', 'b2', 'c2'],
];

function open(rows: Rows = target, look?: Parameters<typeof writeTable>[2]) {
  const editor = createTableEditor();
  registerTablePaste(editor);
  writeTable(editor, rows, look);
  return editor;
}

/** Puts the caret at the start of a cell, or selects from it to another. */
function select(editor: LexicalEditor, from: number, to = from) {
  const keys = cellKeys(editor);
  if (from !== to) return selectCells(editor, keys[from], keys[to]);
  editor.update(
    () => {
      const cell = $getNodeByKey(keys[from]);
      if ($isElementNode(cell)) cell.selectStart();
    },
    { discrete: true }
  );
}

function pasteNodes(editor: LexicalEditor, $nodes: () => LexicalNode[]) {
  editor.update(
    () => {
      const selection = $getSelection();
      if (selection) $insertPastedNodes(editor, selection, $nodes());
    },
    { discrete: true, tag: 'history-push' }
  );
  const table = savedTable(editor);
  expect(table && tableProblem(table)).toBeNull();
}

const paste = (editor: LexicalEditor, rows: Rows, widths?: number[]) =>
  pasteNodes(editor, () => [$createTable(rows, { widths })]);

const $line = (text: string) =>
  $createParagraphNode().append($createTextNode(text));

test('a copied table overwrites the cells from the caret on', () => {
  const editor = open();
  select(editor, 4);
  paste(editor, [
    ['1', '2'],
    ['3', '4'],
  ]);
  expect(readTable(editor)).toEqual([
    ['A', 'B', 'C'],
    ['a1', '1', '2'],
    ['a2', '3', '4'],
  ]);
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  editor.read(() => {});
  expect(readTable(editor)).toEqual(target.map((row) => [...row]));
});

test('rows and columns are added when the copied table is larger', () => {
  const editor = open(target, { headerRow: true, widths: [100, 110, 120] });
  select(editor, 8);
  paste(
    editor,
    [
      ['1', '2x1:2'],
      ['1x2:3', '4', '5'],
      ['6', '7'],
    ],
    [70, 80, 90]
  );
  expect(readTable(editor)).toEqual([
    ['A', 'B', 'C', '', ''],
    ['a1', 'b1', 'c1', '', ''],
    ['a2', 'b2', '1', '2x1:2'],
    ['', '', '1x2:3', '4', '5'],
    ['', '', '6', '7'],
  ]);
  const table = savedTable(editor);
  expect(table?.colWidths).toEqual([100, 110, 120, 80, 90]);
  expect(
    table?.children.map((row) => row.children.map((cell) => cell.headerState))
  ).toEqual([
    [1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0],
  ]);
});

test('one cell or some text goes into every selected cell', () => {
  const editor = open([['A', '2x1:B'], ...target.slice(1)]);
  select(editor, 0, 3);
  paste(editor, [['x']]);
  expect(readTable(editor)[0]).toEqual(['x', '2x1:x']);
  pasteNodes(editor, () => [$createTextNode('text')]);
  expect(readTable(editor).slice(0, 2)).toEqual([
    ['text', '2x1:text'],
    ['text', 'text', 'text'],
  ]);
});

test('one cell joins the text at the caret', () => {
  const editor = open();
  select(editor, 4);
  paste(editor, [['x']]);
  expect(readTable(editor)[1]).toEqual(['a1', 'xb1', 'c1']);
});

test('a block repeats when it fills the selection exactly', () => {
  const editor = open();
  select(editor, 3, 8);
  paste(editor, [['1'], ['2']]);
  expect(readTable(editor).slice(1)).toEqual([
    ['1', '1', '1'],
    ['2', '2', '2'],
  ]);
  select(editor, 3, 7);
  paste(editor, [['x', 'y', 'z']]);
  expect(readTable(editor).slice(1)).toEqual([
    ['x', 'y', 'z'],
    ['2', '2', '2'],
  ]);
});

test('a merged cell that sticks out is split and keeps its text', () => {
  const editor = open([
    ['1x3:side', 'B', 'C'],
    ['b1', 'c1'],
    ['b2', 'c2'],
  ]);
  select(editor, 3);
  paste(editor, [['1', '2', '3']]);
  expect(readTable(editor)).toEqual([
    ['1x3:side', 'B', 'C', ''],
    ['1', '2', '3'],
    ['b2', 'c2', ''],
  ]);
  const wide = open([
    ['2x1:wide', 'C'],
    ['a1', 'b1', 'c1'],
  ]);
  select(wide, 3);
  paste(wide, [['1'], ['2']]);
  expect(readTable(wide)[0]).toEqual(['2x1:wide', 'C']);
  select(wide, 1);
  paste(wide, [['x'], ['y']]);
  expect(readTable(wide)).toEqual([
    ['2x1:wide', 'x'],
    ['a1', '1', 'y'],
    ['', '2', ''],
  ]);
});

test('a table among other text loses its cells, never its words', () => {
  const editor = open();
  select(editor, 4);
  pasteNodes(editor, () => [
    $line('before'),
    $createTable([
      ['1', '2x1:2'],
      ['3', '4', '5'],
    ]),
    $line('after'),
  ]);
  const text = JSON.stringify(readTable(editor)[1][1]);
  for (const word of ['before', '1', '2', '3', '4', '5', 'after', 'b1'])
    expect(text).toContain(word);
  expect(readTable(editor)[1]).toHaveLength(3);
});

test('outside a table nothing changes', () => {
  const editor = open();
  editor.update(() => void $getRoot().getLastChild()?.selectEnd(), {
    discrete: true,
  });
  paste(editor, [['1', '2']]);
  expect(readTable(editor)).toEqual(target.map((row) => [...row]));
  expect(
    editor.read(() =>
      $getRoot()
        .getChildren()
        .map((node) => node.getType())
    )
  ).toEqual(['paragraph', 'table', 'paragraph', 'table']);
});

test('any copied table fits anywhere, and one undo takes it back', () => {
  const random = createRandom(7);
  const table = (): CellSource[][] => {
    const columns = 1 + random.integer(4);
    const rows = Array.from({ length: 1 + random.integer(4) }, (_, y) =>
      Array.from({ length: columns }, (_, x): CellSource => `${y}.${x}`)
    );
    if (columns > 1 && rows.length > 1 && random.chance(0.5))
      rows[0].splice(0, 2, `2x1:wide`);
    return rows;
  };
  for (let round = 0; round < 300; round++) {
    const editor = open(table());
    const last = cellKeys(editor).length;
    select(editor, random.integer(last), random.integer(last));
    const before = JSON.stringify(editor.getEditorState().toJSON());
    const source = table();
    paste(editor, source);
    editor.dispatchCommand(UNDO_COMMAND, undefined);
    editor.read(() => {});
    expect([round, JSON.stringify(editor.getEditorState().toJSON())]).toEqual([
      round,
      before,
    ]);
  }
});

test('cells become text with tabs, and that text becomes the same cells', () => {
  for (const rows of [
    [['a', 'b']],
    [
      ['', 'two\nlines', 'a "word"'],
      ['tab\there', '', ''],
    ],
    [
      ['1', ''],
      ['', '2'],
    ],
  ])
    expect(readCells(writeCells(rows))).toEqual(rows);
  expect(readCells('one line')).toBeNull();
  expect(readCells('a\tb\r\nc\td\r\n')).toEqual([
    ['a', 'b'],
    ['c', 'd'],
  ]);
});

test('the text of selected cells keeps the columns of merged ones in line', () => {
  const editor = open([['1x2:side', 'B', 'C'], ['2x1:wide'], ['a', 'b', 'c']]);
  const text = (from: number, to: number) => {
    select(editor, from, to);
    return editor.read(() => {
      const selection = $getSelection();
      return $isTableSelection(selection)
        ? $selectedCellsText(selection)
        : null;
    });
  };
  expect(text(0, 6)).toBe('side\tB\tC\n\twide\t\na\tb\tc');
  expect(text(5, 6)).toBe('b\tc');
});

test('text with tabs fills cells, and other text stays in its cell', () => {
  const editor = open();
  const pasteText = (text: string) => {
    const event = new Event('paste', { cancelable: true });
    Object.defineProperty(event, 'clipboardData', {
      value: { types: ['text/plain'], getData: () => text },
    });
    return editor.dispatchCommand(PASTE_COMMAND, event as ClipboardEvent);
  };
  select(editor, 4);
  expect(pasteText('1\t2\n3\t4')).toBe(true);
  editor.read(() => {});
  expect(readTable(editor).slice(1)).toEqual([
    ['a1', '1', '2'],
    ['a2', '3', '4'],
  ]);
  select(editor, 4);
  expect(pasteText('no tabs here')).toBe(false);
});
