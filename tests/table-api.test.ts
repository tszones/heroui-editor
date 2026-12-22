import { expect, test } from 'bun:test';
import {
  editTable,
  getSelectedCell,
  setCellStyle,
  setTableWidths,
} from '../src/index.ts';
import {
  cellKeys,
  createTableEditor,
  readTable,
  savedTable,
  selectCells,
  writeTable,
} from './support/table-kit.ts';

function open() {
  const editor = createTableEditor();
  writeTable(editor, [
    ['A', 'B', 'C'],
    ['1', '2', '3'],
  ]);
  const keys = cellKeys(editor);
  selectCells(editor, keys[0], keys[1]);
  return { editor, keys };
}

test('a host can merge and style the selected cells', () => {
  const { editor } = open();
  const cell = getSelectedCell(editor);
  if (!cell) throw new Error('No cell');
  editTable(editor, cell, 'merge');
  editor.read(() => {});
  expect(readTable(editor)[0]).toEqual(['2x1:A+B', 'C']);
  setCellStyle(editor, cell, { align: 'center', background: 'red' });
  editor.read(() => {});
  const [merged, other] = savedTable(editor)?.children[0].children ?? [];
  expect(merged.backgroundColor).toBe('red');
  expect(merged.children[0].format).toBe('center');
  expect(other.backgroundColor).toBeNull();
});

test('widths need one number for each column', () => {
  const { editor, keys } = open();
  setTableWidths(editor, keys[4], { widths: [90, 120, 60], fit: true });
  expect(savedTable(editor)?.colWidths).toEqual([90, 120, 60]);
  for (const widths of [
    [90, 120],
    [90, 120, 0],
    [90, 120, Number.NaN],
  ])
    expect(() =>
      setTableWidths(editor, keys[0], { widths, fit: false })
    ).toThrow(RangeError);
  expect(savedTable(editor)?.colWidths).toEqual([90, 120, 60]);
  setTableWidths(editor, keys[0], { widths: null, fit: false });
  expect(savedTable(editor)?.colWidths).toBeUndefined();
});
