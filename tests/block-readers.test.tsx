import { describe, expect, test } from 'bun:test';
import { Columns2 } from 'lucide-react';
import type { MeasuredBlock } from '../src/block-snapshot.ts';
import { findDropSpot } from '../src/block-spot.ts';
import { gridGap, isGrid } from '../src/block-spot-grid.ts';
import { defineBlock } from '../src/define-block.ts';
import { documentOutline, renderDocumentHtml } from '../src/reader.tsx';

const shown = ({ index, count }: { index: number; count: number }) =>
  `${index + 1}/${count}`;
const photoOfKind = (
  type: string,
  isBlank?: (data: { src: string; tone: string }) => boolean
) =>
  defineBlock({
    type,
    label: 'Photo',
    icon: Columns2,
    content: 'text',
    data: { src: '', tone: 'plain' },
    isBlank,
    View: ({ children }) => <p>{children}</p>,
    toHtml: ({ children, ...place }) => (
      <figure title={shown(place)}>{children}</figure>
    ),
  });
const albumOfKind = (type: string, item: ReturnType<typeof photoOfKind>) =>
  defineBlock({
    type,
    label: 'Album',
    icon: Columns2,
    content: 'items',
    item,
    data: {},
    View: ({ children }) => <div>{children}</div>,
    toHtml: ({ count, children }) => (
      <div title={`${count} in all`}>{children}</div>
    ),
  });
const album = albumOfKind(
  'album',
  photoOfKind('photo', ({ src }) => !src)
);

const words = (text: string) => ({ type: 'text', text, version: 1 });
const item = (src: string, text = '') => ({
  type: 'photo',
  version: 1,
  src,
  tone: 'loud',
  children: text ? [words(text)] : [],
});
const page = (...children: object[]) => ({
  root: { type: 'root', version: 1, children },
});
const albumOf = (...children: object[]) => ({
  type: 'album',
  version: 1,
  children,
});
const html = (value: object) =>
  renderDocumentHtml(value, { extensions: [album] });

describe('items nobody wrote', () => {
  test('readers do not see them, and they do not count', () => {
    const result = html(
      page(
        albumOf(item(''), item('a.png'), item('', 'Only words'), item('', ' '))
      )
    );
    expect(result).toContain('2 in all');
    expect(result.match(/<figure title="[^"]*"/g)).toEqual([
      '<figure title="1/2"',
      '<figure title="2/2"',
    ]);
  });

  test('without isBlank an item is blank while its fields are new', () => {
    const row = albumOfKind('row', photoOfKind('plain'));
    const entry = (tone: string) => ({ ...item(''), type: 'plain', tone });
    const result = renderDocumentHtml(
      page({ ...albumOf(entry('plain'), entry('loud')), type: 'row' }),
      { extensions: [row] }
    );
    expect(result).toContain('1 in all');
  });

  test('titles inside a block stay out of the outline', () => {
    const heading = (tag: string, text: string) => ({
      type: 'heading',
      tag,
      version: 1,
      children: [words(text)],
    });
    const saved = page(heading('h2', 'Top'), albumOf(heading('h3', '1,284')));
    expect(documentOutline(saved).map(({ text }) => text)).toEqual(['Top']);
  });
});

const cell = (key: string, column: number, row: number): MeasuredBlock => ({
  key,
  kind: 'section',
  image: null,
  box: {
    left: column * 110,
    right: column * 110 + 100,
    top: row * 60,
    bottom: row * 60 + 50,
  },
  head: row * 60,
  list: null,
  hasRoom: false,
  lanes: [],
  inner: [],
});
const cells = [
  cell('a', 0, 0),
  cell('b', 1, 0),
  cell('c', 2, 0),
  cell('d', 0, 1),
];

describe('dragging in a grid', () => {
  const holder: MeasuredBlock = {
    ...cell('grid', 0, 0),
    box: { left: 0, right: 320, top: 0, bottom: 110 },
    inner: cells,
  };
  const at = (key: string, x: number, y: number) =>
    findDropSpot(
      [holder],
      { x, y, edge: 0, sides: true },
      { keys: new Set([key]), kind: 'other' }
    );

  test('the left half goes before, the right half after', () => {
    expect(at('c', 20, 45)?.place).toMatchObject({
      target: 'a',
      side: 'before',
    });
    expect(at('d', 180, 5)?.place).toMatchObject({
      target: 'b',
      side: 'after',
    });
    expect(at('a', 300, 5)?.place).toMatchObject({
      target: 'c',
      side: 'after',
    });
    expect(at('a', 80, 80)?.place).toMatchObject({
      target: 'd',
      side: 'after',
    });
  });

  test('the line is upright, in the gap', () => {
    expect(at('d', 180, 5)?.line).toEqual({
      top: 0,
      bottom: 50,
      left: 215,
      right: 215,
    });
    expect(gridGap(cells, { x: 90, y: 5 }, 5).line).toEqual(
      gridGap(cells, { x: 115, y: 5 }, 5).line
    );
  });

  test('nothing happens beside itself', () => {
    expect(at('b', 80, 20)).toBeNull();
    expect(at('b', 130, 20)).toBeNull();
    expect(at('b', 230, 20)).toBeNull();
  });

  test('blocks below each other are no grid', () => {
    expect(isGrid(cells)).toBe(true);
    expect(isGrid([cells[0], cells[3]])).toBe(false);
  });
});
