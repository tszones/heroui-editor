import { expect, test } from 'bun:test';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import { searchBlockMenu } from '../src/block-menu-filter.ts';
import { isActionMenu } from '../src/block-menu-model.ts';
import { resolveEditorMessages } from '../src/editor-messages.tsx';
import { readTableFacts } from '../src/table-facts.ts';
import {
  type TableMenuKind,
  tableMenuEntries,
} from '../src/table-menu-model.ts';
import { runTableAction } from '../src/table-run.ts';
import {
  cellKeys,
  createTableEditor,
  readTable,
  savedTable,
  selectCells,
  writeTable,
} from './support/table-kit.ts';

const rows = [
  ['Name', 'Price', 'Note'],
  ['Pen', '2', ''],
  ['Ink', '9', 'blue'],
];

function open(
  kind: TableMenuKind,
  cell: number,
  messages = resolveEditorMessages()
) {
  const editor = createTableEditor();
  writeTable(editor, rows, { headerRow: true });
  const key = cellKeys(editor)[cell];
  const facts = readTableFacts(editor, key);
  if (!facts) throw new Error('no cell');
  return { editor, key, menu: tableMenuEntries(kind, { messages, facts }) };
}

const ids = (menu: ReturnType<typeof open>['menu']) =>
  menu.map((group) => group.map(({ id }) => id));

const options = { locale: 'en' };

test('the menu of a row and of a column', () => {
  expect(ids(open('row', 4).menu)).toEqual([
    ['above', 'below'],
    ['duplicateRow', 'moveRowUp', 'moveRowDown'],
    ['align', 'fill', 'clear'],
    ['deleteRow'],
  ]);
  expect(ids(open('column', 0).menu)).toEqual([
    ['left', 'right'],
    ['duplicateColumn', 'moveColumnRight'],
    ['sortAscending', 'sortDescending'],
    ['width', 'align', 'fill', 'clear'],
    ['headerColumn', 'freezeColumn'],
    ['deleteColumn'],
  ]);
});

test('only what would change something is offered', () => {
  // The first row has nowhere to go, and an empty cell nothing to clear.
  expect(ids(open('row', 0).menu)).toContainEqual(['header']);
  expect(ids(open('row', 0).menu).flat()).not.toContain('moveRowUp');
  expect(ids(open('cells', 5).menu).flat()).not.toContain('clear');
  expect(ids(open('cells', 4).menu).flat()).not.toContain('merge');
});

test('no widths are offered where a style shows the rows as cards', () => {
  const { editor, key } = open('column', 4);
  const facts = readTableFacts(editor, key);
  if (!facts) throw new Error('no cell');
  const entries = (kind: TableMenuKind, isCards: boolean) =>
    JSON.stringify(
      tableMenuEntries(kind, {
        messages: resolveEditorMessages(),
        facts: { ...facts, isCards },
      })
    );
  for (const kind of ['column', 'cells'] as const) {
    expect(entries(kind, false)).toContain('width:fit');
    expect(entries(kind, true)).not.toContain('width:');
    expect(entries(kind, true)).not.toContain('table:even');
  }
});

test('every action has a name, an icon and a translation', () => {
  const zh = resolveEditorMessages(editorMessagesFor('zh-CN'));
  for (const kind of ['row', 'column', 'cells'] as const) {
    const english = open(kind, 0).menu.flat();
    const chinese = open(kind, 0, zh).menu.flat();
    const actions = (menu: typeof english) =>
      menu.flatMap((entry) =>
        isActionMenu(entry)
          ? [entry, ...entry.sections.flatMap((section) => section.actions)]
          : [entry]
      );
    const translated = actions(chinese);
    for (const [index, { label, icon }] of actions(english).entries()) {
      expect(label.length).toBeGreaterThan(0);
      expect(icon).toBeDefined();
      expect(translated[index].label).toMatch(/[\u4e00-\u9fff]/);
    }
  }
});

test('search finds an action by its English name in any language', () => {
  const zh = resolveEditorMessages(editorMessagesFor('zh-CN'));
  const found = searchBlockMenu(open('cells', 4, zh).menu, 'duplicate row');
  expect(found.flatMap(({ actions }) => actions.map(({ id }) => id))).toEqual([
    'duplicateRow',
  ]);
});

test('a search lists each part of the menu once', () => {
  const found = searchBlockMenu(open('cells', 4).menu, 'i');
  const headings = found.map(({ label }) => label);
  expect(headings).toContain('Row');
  expect(new Set(headings).size).toBe(headings.length);
});

test('alignment, background and width run on all selected cells', () => {
  const { editor } = open('cells', 4);
  const keys = cellKeys(editor);
  selectCells(editor, keys[3], keys[7]);
  const run = (id: string) => runTableAction(editor, keys[3], id, options);
  run('align:center');
  run('valign:middle');
  run('fill:warning');
  editor.read(() => {});
  const table = savedTable(editor);
  const look = (y: number, x: number) => {
    const cell = table?.children[y].children[x];
    return [
      cell?.children[0].format,
      cell?.verticalAlign,
      Boolean(cell?.backgroundColor),
    ];
  };
  expect([look(1, 0), look(2, 1)]).toEqual([
    ['center', 'middle', true],
    ['center', 'middle', true],
  ]);
  expect(look(1, 2)).toEqual(['', undefined, false]);
  expect(readTable(editor)).toEqual(rows);
});

test('full width is a switch that is saved with the table', () => {
  const { editor, key } = open('cells', 4);
  const saved = () =>
    (savedTable(editor) as { $?: { blockOptions?: unknown } } | null)?.$
      ?.blockOptions;
  runTableAction(editor, key, 'table:full', options);
  expect(saved()).toEqual({ fitContent: true });
  runTableAction(editor, key, 'table:full', options);
  expect(saved()).toEqual({ fitContent: false });
});

test('names follow the screen where the first column is on the right', () => {
  const { editor, key } = open('column', 5);
  const facts = readTableFacts(editor, key);
  if (!facts) throw new Error('No table');
  const labels = (isRtl: boolean) =>
    tableMenuEntries('column', {
      messages: resolveEditorMessages(),
      facts: { ...facts, isRtl },
    })[0].map(({ id, label }) => [id, label]);
  expect(labels(false)[0]).toEqual(['left', 'Insert column left']);
  expect(labels(true)[0]).toEqual(['left', 'Insert column right']);
});
