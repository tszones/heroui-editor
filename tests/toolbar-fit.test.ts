import { expect, test } from 'bun:test';
import { type FitEntry, fitToolbar } from '../src/toolbar-fit.ts';

const line = (id: string): FitEntry => ({ id, priority: null, width: 1 });
const item = (id: string, priority: number, width = 32): FitEntry => ({
  id,
  priority,
  width,
});
const fit = (entries: FitEntry[], room: number) =>
  [...fitToolbar(entries, room, 4, 32)].sort();

const row = [
  item('undo', 8),
  line('one'),
  item('bold', 9),
  item('code', 1),
  line('two'),
  item('link', 5),
];

test('a row that fits keeps everything and needs no menu', () => {
  expect(fit(row, 150)).toEqual([]);
});

test('the lowest priority leaves first and makes room for the menu', () => {
  // The menu is as wide as the button it replaces, so a second one goes too.
  expect(fit(row, 149)).toEqual(['code', 'link', 'two']);
  expect(fit(row, 109)).toEqual(['code', 'link', 'two']);
  expect(fit(row, 108)).toEqual(['code', 'link', 'one', 'two', 'undo']);
});

test('a line never stands at an edge or next to another line', () => {
  const entries = [
    line('start'),
    item('a', 9),
    line('left'),
    item('b', 1),
    line('right'),
    item('c', 9),
  ];
  expect(fit(entries, 1000)).toEqual(['start']);
  expect(fit(entries, 112)).toEqual(['b', 'right', 'start']);
});

test('among equals the last one leaves first', () => {
  const equal = [item('a', 0), item('b', 0), item('c', 0)];
  expect(fit(equal, 103)).toEqual(['b', 'c']);
  expect(fit(equal, 104)).toEqual([]);
});

test('a row narrower than one button still answers', () => {
  expect(fit(row, 10)).toHaveLength(row.length);
});
