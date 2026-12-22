import { expect, test } from 'bun:test';
import { nextOption, placeSlashMenu } from '../src/slash-menu-geometry.ts';

const cell = (column: number, row: number) => ({
  left: column * 50,
  right: column * 50 + 48,
  top: row * 40,
  bottom: row * 40 + 38,
});
const list = [0, 1, 2].map((row) => cell(0, row));
// Three columns, with one option in the last row.
const grid = [0, 1, 2, 3, 4, 5, 6].map((i) => cell(i % 3, Math.floor(i / 3)));

test('a list moves one option at a time and stops at both ends', () => {
  expect(nextOption(list, 0, 'down')).toBe(1);
  expect(nextOption(list, 2, 'down')).toBe(2);
  expect(nextOption(list, 0, 'up')).toBe(0);
});

test('left and right stay with the text in a list', () => {
  expect(nextOption(list, 1, 'left')).toBeNull();
  expect(nextOption(list, 1, 'right')).toBeNull();
});

test('a grid keeps the column and uses the nearest option in a short row', () => {
  expect(nextOption(grid, 1, 'down')).toBe(4);
  expect(nextOption(grid, 5, 'down')).toBe(6);
  expect(nextOption(grid, 4, 'up')).toBe(1);
  expect(nextOption(grid, 2, 'right')).toBe(3);
  expect(nextOption(grid, 2, 'right', true)).toBe(1);
});

test('without layout the document order is used', () => {
  const flat = list.map(() => ({ left: 0, right: 0, top: 0, bottom: 0 }));
  expect(nextOption(flat, 0, 'down')).toBe(1);
  expect(nextOption([], -1, 'down')).toBeNull();
});

const input = {
  placement: 'caret',
  caret: { left: 100, right: 110, top: 100, bottom: 120 },
  panel: { width: 260, height: 300 },
  area: { top: 0, left: 0, right: 800, bottom: 600 },
  rtl: false,
} as const;

test('the menu opens below the slash and flips near the bottom', () => {
  expect(placeSlashMenu(input)).toMatchObject({ side: 'below', left: 100 });
  const caret = { left: 700, right: 710, top: 520, bottom: 540 };
  const flipped = placeSlashMenu({ ...input, caret });
  expect(flipped).toMatchObject({ side: 'above', left: 532 });
  expect(flipped.maxHeight).toBeGreaterThan(300);
});

test('the side is kept while results shrink, and the menu mirrors in RTL', () => {
  const caret = { left: 400, right: 410, top: 350, bottom: 370 };
  const panel = { width: 260, height: 60 };
  expect(placeSlashMenu({ ...input, caret, panel, side: 'above' }).side).toBe(
    'above'
  );
  expect(placeSlashMenu({ ...input, caret, rtl: true }).left).toBe(150);
});
