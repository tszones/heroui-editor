import { expect, test } from 'bun:test';
import { fromSlate, fromTiptap, type SlateElement } from '../src/migrate.ts';
import { reload, savedText } from './migrate-helpers.ts';

const cell = (type: string, text = '字'): SlateElement => ({
  type,
  children: [{ type: 'p', children: [{ text }] }],
});
function convert(colSizes: unknown[], cells = 3) {
  const row = {
    type: 'tr',
    children: Array.from({ length: cells }, () => cell('td')),
  };
  const result = fromSlate([{ type: 'table', colSizes, children: [row] }]);
  expect(savedText(reload(result.state))).toEqual(savedText(result.state));
  const [table] = result.state.root.children as { colWidths?: number[] }[];
  return { widths: table.colWidths, notes: result.notes };
}

test('a column without a width gets the usual one', () => {
  expect(convert([0, 470, null])).toEqual({
    widths: [120, 470, 120],
    notes: [],
  });
  expect(convert([300])).toEqual({ widths: [300, 120, 120], notes: [] });
  expect(convert([0, 0, 0])).toEqual({ widths: undefined, notes: [] });
});

test('a width that cannot be used is listed', () => {
  for (const sizes of [
    ['50%', 200, 100],
    [-5, 200, 100],
    [9e9, 200, 100],
  ])
    expect(convert(sizes)).toMatchObject({
      widths: [120, 200, 100],
      notes: [{ feature: 'table-layout', value: { widths: sizes } }],
    });
  expect(convert([90, 90, 90, 90]).notes).toHaveLength(1);
});

test('the first row that has a width decides, beside a tall cell too', () => {
  const td = (attrs: Record<string, unknown>) => ({
    type: 'tableCell',
    attrs,
    content: [],
  });
  const tr = (...content: ReturnType<typeof td>[]) => ({
    type: 'tableRow',
    content,
  });
  const { state, notes } = fromTiptap([
    {
      type: 'table',
      content: [
        tr(td({ rowspan: 2, colwidth: [80] }), td({ colwidth: null })),
        tr(td({ colwidth: [200] })),
      ],
    },
  ]);
  expect(state.root.children[0]).toMatchObject({ colWidths: [80, 200] });
  expect(notes).toEqual([]);
});
