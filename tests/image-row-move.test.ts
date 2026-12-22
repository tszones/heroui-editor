import { describe, expect, test } from 'bun:test';
import { dropBlocks } from '../src/block-drop.ts';
import {
  deleteBlocks,
  duplicateBlocks,
  moveBlocks,
} from '../src/block-edit.ts';
import { registerImageRows } from '../src/image-row-view.ts';
import { editorWith, flush, keysOf, read, text, undo } from './block-doc.ts';
import { aim, drop } from './block-layout.ts';

const rowDoc = `
  Above
  <image> A
  <image> +B
  <image> +C
  Below`;

/** Runs a command, compares the document, and undoes it again. */
function change(
  source: string,
  names: string[],
  run: (editor: ReturnType<typeof editorWith>, keys: string[]) => void,
  expected: string
) {
  const editor = editorWith(source);
  registerImageRows(editor);
  run(editor, keysOf(editor, ...names.map((name) => image(source, name))));
  flush(editor);
  expect(read(editor)).toBe(text(expected));
  undo(editor);
  expect(read(editor)).toBe(text(source));
}

/** One letter is an image, first in its row or not. */
const image = (source: string, name: string) => {
  if (name.length > 1) return name;
  const beside = `<image> +${name}`;
  return source.includes(beside) ? beside : `<image> ${name}`;
};

const up = (editor: ReturnType<typeof editorWith>, keys: string[]) =>
  moveBlocks(editor, keys, 'up');
const down = (editor: ReturnType<typeof editorWith>, keys: string[]) =>
  moveBlocks(editor, keys, 'down');

describe('moving with the keyboard', () => {
  test('an image goes along its row, then out of it', () => {
    change(
      rowDoc,
      ['A'],
      down,
      `
      Above
      <image> B
      <image> +A
      <image> +C
      Below`
    );
    change(
      rowDoc,
      ['C'],
      down,
      `
      Above
      <image> A
      <image> +B
      Below
      <image> C`
    );
    change(
      rowDoc,
      ['A'],
      up,
      `
      <image> A
      Above
      <image> B
      <image> +C
      Below`
    );
  });

  test('other blocks pass the whole row', () => {
    change(
      rowDoc,
      ['Above'],
      down,
      `
      <image> A
      <image> +B
      <image> +C
      Above
      Below`
    );
    change(
      rowDoc,
      ['Below'],
      up,
      `
      Above
      Below
      <image> A
      <image> +B
      <image> +C`
    );
  });
});

describe('taking images away', () => {
  test('the next one takes over as the first of the row', () => {
    const twoRows = `
      <image> A
      <image> +B
      <image> C
      <image> +D
      <image> +E`;
    change(
      twoRows,
      ['C'],
      deleteBlocks,
      `
      <image> A
      <image> +B
      <image> D
      <image> +E`
    );
    change(
      twoRows,
      ['A', 'D'],
      deleteBlocks,
      `
      <image> B
      <image> C
      <image> +E`
    );
  });

  test('moving elsewhere keeps both sides in order', () => {
    const editor = editorWith(rowDoc);
    registerImageRows(editor);
    const [a, below, c] = keysOf(editor, '<image> A', 'Below', '<image> +C');
    dropBlocks(editor, [a], { target: below, side: 'after' });
    flush(editor);
    expect(read(editor)).toBe(
      text(`
      Above
      <image> B
      <image> +C
      Below
      <image> A`)
    );
    dropBlocks(editor, [below], { target: c, side: 'before' });
    flush(editor);
    expect(read(editor)).toBe(
      text(`
      Above
      Below
      <image> B
      <image> +C
      <image> A`)
    );
  });
});

test('a copy stands beside the original while the row has room', () => {
  change(
    rowDoc,
    ['B'],
    duplicateBlocks,
    `
    Above
    <image> A
    <image> +B
    <image> +B
    <image> +C
    Below`
  );
  change(
    `
    <image> A
    <image> +B
    <image> +C
    <image> +D
    Below`,
    ['A'],
    duplicateBlocks,
    `
    <image> A
    <image> +B
    <image> +C
    <image> +D
    <image> A
    Below`
  );
  change(
    rowDoc,
    ['B', 'C', 'Below'],
    duplicateBlocks,
    `
    Above
    <image> A
    <image> +B
    <image> +C
    Below
    <image> B
    <image> +C
    Below`
  );
});

describe('dragging', () => {
  const pair = `
    Text
    <image> A
    <image> B`;

  test('an image beside another makes a row, on both sides', () => {
    const beside = (first: string, second: string) => `
      Text
      <image> ${first}
      <image> +${second}`;
    drop(
      pair,
      ['<image> A'],
      '<image> B',
      { y: 0.5, x: 0.9 },
      beside('B', 'A')
    );
    drop(
      pair,
      ['<image> A'],
      '<image> B',
      { y: 0.5, x: 0.1 },
      beside('A', 'B')
    );
    // The middle still means above or below.
    drop(
      pair,
      ['<image> A'],
      '<image> B',
      { y: 0.8, x: 0.5 },
      `
      Text
      <image> B
      <image> A`
    );
  });

  test('along a row, with an upright line where the image lands', () => {
    drop(
      rowDoc,
      ['<image> A'],
      '<image> +C',
      { y: 0.5, x: 0.8 },
      `
      Above
      <image> B
      <image> +C
      <image> +A
      Below`
    );
    const editor = editorWith(rowDoc);
    const spot = aim(editor, ['<image> A'], '<image> +C', { y: 0.5, x: 0.2 });
    expect(spot?.line.left).toBe(spot?.line.right);
    for (const x of [0.2, 0.8])
      expect(
        aim(editor, ['<image> +B'], '<image> +B', { y: 0.5, x })
      ).toBeNull();
  });

  test('out of a row, below or above it', () => {
    drop(
      rowDoc,
      ['<image> +B'],
      'Below',
      { y: 0.2 },
      `
      Above
      <image> A
      <image> +C
      <image> B
      Below`
    );
  });
});

describe('dragging to a row', () => {
  test('text goes above or below it, never into it', () => {
    for (const x of [0.1, 0.5, 0.95])
      drop(
        rowDoc,
        ['Above'],
        '<image> +B',
        { y: 0.8, x },
        `
        <image> A
        <image> +B
        <image> +C
        Above
        Below`
      );
  });

  test('a full row takes no more', () => {
    const full = `
      <image> E
      <image> A
      <image> +B
      <image> +C
      <image> +D`;
    drop(
      full,
      ['<image> E'],
      '<image> +C',
      { y: 0.8, x: 0.9 },
      `
      <image> A
      <image> +B
      <image> +C
      <image> +D
      <image> E`
    );
  });
});
