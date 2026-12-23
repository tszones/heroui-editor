import { describe, expect, test } from 'bun:test';
import {
  addColumn,
  addRow,
  fillCells,
  readSheet,
  removeColumn,
  removeRow,
  squared,
} from '../src/block-grid-cells.ts';

const cells = [
  ['', 'This year'],
  ['May', '120'],
];

describe('the small table of a block', () => {
  test('reads rows from a spreadsheet and leaves one value alone', () => {
    expect(readSheet('\tA\r\nQ1\t10\r\n')).toEqual([
      ['', 'A'],
      ['Q1', '10'],
    ]);
    expect(readSheet('120')).toBeNull();
    expect(readSheet('120\n')).toBeNull();
  });

  test('pastes from the chosen place, and grows up to its limits', () => {
    const limit = { rows: 3, columns: 3 };
    const sheet = [
      ['130', '90', 'x'],
      ['140', '95'],
      ['150', '99'],
    ];
    expect(fillCells(cells, sheet, { row: 1, column: 1 }, limit)).toEqual([
      ['', 'This year', ''],
      ['May', '130', '90'],
      ['', '140', '95'],
    ]);
  });

  test('stays a rectangle when rows and columns come and go', () => {
    expect(squared([['a'], ['b', 'c']])).toEqual([
      ['a', ''],
      ['b', 'c'],
    ]);
    expect(addRow(cells).at(-1)).toEqual(['', '']);
    expect(addColumn(cells)[1]).toEqual(['May', '120', '']);
    expect(removeRow(cells, 1)).toEqual([['', 'This year']]);
    expect(removeColumn(cells, 1)).toEqual([[''], ['May']]);
  });
});
