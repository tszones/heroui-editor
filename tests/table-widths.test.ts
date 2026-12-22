import { expect, test } from 'bun:test';
import { edgeNear, lineAt } from '../src/table-boxes.ts';
import { nearestTarget } from '../src/table-line-drag.ts';
import {
  evenWidths,
  fitColumn,
  minColumnWidth,
  resizeColumn,
  wholeWidths,
} from '../src/table-widths.ts';

const sum = (widths: readonly number[]) =>
  widths.reduce((total, width) => total + width, 0);

test('in a table that fills the page the next column gives way', () => {
  expect(resizeColumn([200, 200, 200], 0, 50, 600)).toEqual([250, 150, 200]);
  expect(resizeColumn([200, 200, 200], 1, -80, 600)).toEqual([200, 120, 280]);
});

test('the table grows once the next column is as narrow as it can be', () => {
  const next = resizeColumn([200, 200, 200], 0, 300, 600);
  expect(next).toEqual([500, minColumnWidth, 200]);
  expect(sum(next)).toBeGreaterThan(600);
});

test('a table wider than the page first loses what does not fit', () => {
  // 100px reach past the page: only the rest goes to the next column.
  expect(resizeColumn([400, 200, 200], 0, -150, 700)).toEqual([250, 250, 200]);
  expect(resizeColumn([400, 200, 200], 0, -60, 700)).toEqual([340, 200, 200]);
  expect(resizeColumn([400, 200, 200], 0, 60, 700)).toEqual([460, 200, 200]);
});

test('every step of a drag starts from the widths before it', () => {
  const start = [220, 180, 200];
  resizeColumn(start, 0, 400, 600);
  expect(resizeColumn(start, 0, 0, 600)).toEqual(start);
});

test('a table that ends with its columns changes one column only', () => {
  expect(resizeColumn([200, 200], 0, 90, null)).toEqual([290, 200]);
  expect(resizeColumn([200, 200], 1, -190, null)).toEqual([
    200,
    minColumnWidth,
  ]);
});

test('fitting the last column of a full table changes the one before it', () => {
  expect(fitColumn([200, 200, 200], 2, 80, 600)).toEqual([200, 320, 80]);
  expect(fitColumn([200, 200, 200], 2, 80, null)).toEqual([200, 200, 80]);
  expect(fitColumn([600], 0, 80, 600)).toEqual([80]);
});

test('even widths keep the size of the table', () => {
  expect(evenWidths([100, 300, 200], { first: 0, last: 1 })).toEqual([
    200, 200, 200,
  ]);
  expect(sum(evenWidths([101, 300, 250], { first: 0, last: 2 }))).toBeCloseTo(
    651
  );
});

test('saved widths are whole pixels and no edge drifts', () => {
  const widths = Array.from({ length: 12 }, () => 66.4);
  const whole = wholeWidths(widths);
  expect(whole.every(Number.isInteger)).toBe(true);
  let edge = 0;
  let exact = 0;
  for (const [column, width] of whole.entries()) {
    edge += width;
    exact += widths[column];
    expect(Math.abs(edge - exact)).toBeLessThanOrEqual(0.5);
  }
});

test('the pointer finds its row and the nearest edge', () => {
  const edges = [10, 110, 160, 300];
  expect([5, 10, 109, 110, 299, 300].map((at) => lineAt(edges, at))).toEqual([
    null,
    0,
    0,
    1,
    2,
    null,
  ]);
  expect(edgeNear(edges, 113, 5)).toBe(1);
  expect(edgeNear(edges, 120, 5)).toBeNull();
  expect(edgeNear(edges, 11, 5)).toBeNull();
});

test('a row only moves once another place is nearer than its own', () => {
  const edges = [0, 50, 100, 150, 200];
  const range = { first: 1, last: 1 };
  const targets = [0, 3, 4];
  expect(nearestTarget(edges, targets, range, 70)).toBeNull();
  expect(nearestTarget(edges, targets, range, 120)).toBeNull();
  expect(nearestTarget(edges, targets, range, 130)).toBe(3);
  expect(nearestTarget(edges, targets, range, 500)).toBe(4);
  expect(nearestTarget(edges, targets, range, 20)).toBe(0);
});
