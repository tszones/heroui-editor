import { describe, expect, test } from 'bun:test';
import { readDraggedBlocks } from '../src/block-drop.ts';
import { findDropSpot } from '../src/block-spot.ts';
import { editorWith, keysOf } from './block-doc.ts';
import { aim, drop, layOut } from './block-layout.ts';

const lines = `
  A
  B
  C
  D`;

describe('between blocks', () => {
  test('the upper half goes above, the lower half below', () => {
    drop(lines, ['A'], 'C', { y: 0.2 }, 'B\nA\nC\nD');
    drop(lines, ['A'], 'C', { y: 0.8 }, 'B\nC\nA\nD');
    drop(lines, ['D'], 'A', { y: 0.2 }, 'D\nA\nB\nC');
    drop(lines, ['A', 'C'], 'D', { y: 0.8 }, 'B\nD\nA\nC');
  });

  test('both blocks around a gap draw the same line', () => {
    const editor = editorWith(lines);
    const above = aim(editor, ['A'], 'C', { y: 0.8 });
    const below = aim(editor, ['A'], 'D', { y: 0.2 });
    expect(above).toEqual(below);
    expect(above?.line).toEqual({
      top: 115,
      bottom: 115,
      left: 0,
      right: 1000,
    });
  });

  test('nothing happens where the blocks are already', () => {
    const editor = editorWith(lines);
    for (const [over, y] of [
      ['A', 0.8],
      ['B', 0.2],
      ['B', 0.5],
      ['B', 0.9],
      ['C', 0.2],
    ] as const)
      expect(aim(editor, ['B'], over, { y })).toBeNull();
    expect(aim(editor, ['B', 'C'], 'D', { y: 0.2 })).toBeNull();
    expect(aim(editor, ['B', 'D'], 'C', { y: 0.2 })).not.toBeNull();
  });
});

describe('beside a block', () => {
  test('the end of a line makes two columns', () => {
    drop(
      lines,
      ['A'],
      'C',
      { y: 0.5, x: 0.95 },
      `
      B
      <sideBySide>
        |
          C
        |
          A
      D`
    );
    drop(
      lines,
      ['A', 'B'],
      'D',
      { y: 0.5, x: -0.1 },
      `
      C
      <sideBySide>
        |
          A
          B
        |
          D`
    );
  });

  test('a list stays in one piece', () => {
    drop(
      `
      A
      - One
        - Deep
      - Two`,
      ['A'],
      'Two',
      { y: 0.5, x: 0.95 },
      `
      <sideBySide>
        |
          - One
            - Deep
          - Two
        |
          A`
    );
    drop(
      `
      - One
      - Two`,
      ['Two'],
      'One',
      { y: 0.5, x: 0.95 },
      `
      <sideBySide>
        |
          - One
        |
          - Two`
    );
  });
});

describe('beside a column', () => {
  test('columns take more columns, up to five', () => {
    const set = `
      A
      <columns>
        |
          One
        |
          Two
        |
          Three`;
    drop(
      set,
      ['A'],
      'One',
      { y: 0.5, x: 0.99 },
      `
      <columns>
        |
          One
        |
          A
        |
          Two
        |
          Three`
    );
    const editor = editorWith(set);
    expect(aim(editor, ['Three'], '<columns>', { y: 0.5, x: 0.99 })).toBeNull();
    expect(aim(editor, ['Two'], 'One', { y: 0.5, x: 0.99 })).toBeNull();
  });

  test('columns do not go into columns, and never on a phone', () => {
    const editor = editorWith(lines);
    const [key] = keysOf(editor, 'A');
    const point = { x: 990, y: 95, edge: 0, sides: false };
    const spot = findDropSpot(
      layOut(editor),
      point,
      readDraggedBlocks(editor, [key])
    );
    expect(spot?.place.side).toBe('after');
  });
});
