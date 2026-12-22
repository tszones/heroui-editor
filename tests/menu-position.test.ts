import { expect, test } from 'bun:test';
import { sameMenuPosition } from '../src/menu-position.ts';

test('a late scroll event leaves a menu alone unless its words moved', () => {
  const placed = { top: 120, left: 40, maxHeight: 300 };
  expect(sameMenuPosition(placed, { ...placed, top: 120.4 })).toBe(true);
  expect(sameMenuPosition(placed, { ...placed, maxHeight: 200 })).toBe(true);
  expect(sameMenuPosition(placed, { ...placed, top: 90 })).toBe(false);
  expect(sameMenuPosition(placed, { bottom: 120, left: 40 })).toBe(false);
  expect(sameMenuPosition(placed, null)).toBe(false);
  expect(sameMenuPosition(null, placed)).toBe(false);
});
