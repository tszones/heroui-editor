import { expect, test } from 'bun:test';
import { $isTableNode } from '@lexical/table';
import { $getRoot, type LexicalEditor } from 'lexical';
import {
  fillHoles,
  type Pair,
  type PlacedCell,
  type TableGrid,
} from '../src/table-grid.ts';
import { $lookAtGrid } from '../src/table-grid-view.ts';
import { maxRows } from '../src/table-insert.ts';
import { runTableAction } from '../src/table-run.ts';
import {
  cellKeys,
  createTableEditor,
  writeTable,
} from './support/table-kit.ts';

const sheet = (rows: number, columns: number) =>
  Array.from({ length: rows }, (_, y) =>
    Array.from({ length: columns }, (_, x) => `${y}-${x}`)
  );
const options = { locale: 'en', resizeWithKeys: () => {} };

const inTable = <T>(
  editor: LexicalEditor,
  read: (table: Parameters<typeof $lookAtGrid>[0]) => T
): T =>
  editor.read(() => {
    const table = $getRoot().getChildren().find($isTableNode);
    if (!table) throw new Error('no table');
    return read(table);
  });

test('a table of 1000 rows takes another one', () => {
  const editor = createTableEditor();
  writeTable(editor, sheet(1000, 3), { headerRow: true });
  runTableAction(editor, cellKeys(editor)[3 * 500], 'below', options);
  const { length } = inTable(editor, (table) => table.getChildren());
  expect(length).toBe(1001);
  expect(maxRows).toBeGreaterThan(length);
});

test('the grid to look at is read again only when its cells change', () => {
  const editor = createTableEditor();
  writeTable(editor, sheet(3, 2));
  const first = inTable(editor, $lookAtGrid);
  expect(inTable(editor, $lookAtGrid)).toBe(first);
  editor.update(() => $getRoot().getAllTextNodes()[3].setTextContent('new'), {
    discrete: true,
  });
  expect(inTable(editor, $lookAtGrid)).toBe(first);
  runTableAction(editor, cellKeys(editor)[0], 'below', options);
  const next = inTable(editor, $lookAtGrid);
  expect(next).not.toBe(first);
  expect(next.size).toEqual([4, 2]);
  expect(first.size).toEqual([3, 2]);
});

test('every slot without a cell gets one, also beside cells that span', () => {
  const cell = (start: Pair, span: Pair): PlacedCell => ({
    start,
    span,
    node: null,
    header: 0,
  });
  const grid: TableGrid = {
    size: [3, 2],
    cells: [cell([0, 0], [2, 1]), cell([0, 1], [1, 1]), cell([2, 1], [1, 1])],
    rows: [null, null, null],
    widths: null,
    focus: [false, false],
  };
  fillHoles(grid);
  expect(grid.cells.slice(3).map(({ start }) => start)).toEqual([
    [1, 1],
    [2, 0],
  ]);
  fillHoles(grid);
  expect(grid.cells).toHaveLength(5);
});
