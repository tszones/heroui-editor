import { describe, expect, test } from 'bun:test';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import { readBlocksJson } from '../src/block-clipboard.ts';
import { readBlockFacts } from '../src/block-facts.ts';
import { searchBlockMenu } from '../src/block-menu-filter.ts';
import {
  type BlockMenuOptions,
  blockMenu,
  isActionMenu,
} from '../src/block-menu-model.ts';
import { runBlockAction } from '../src/block-run.ts';
import { resolveEditorMessages } from '../src/editor-messages.tsx';
import { defaultHeadingLevels, offersBlock } from '../src/heading-levels.ts';
import { editorWith, flush, keysOf, read, undo } from './block-doc.ts';

type Editor = ReturnType<typeof editorWith>;

const english = resolveEditorMessages();
const chinese = resolveEditorMessages(editorMessagesFor('zh-CN'));

function menuFor(
  editor: Editor,
  keys: string[],
  options: Partial<BlockMenuOptions> = {}
) {
  return blockMenu({
    messages: english,
    facts: readBlockFacts(editor, keys),
    apple: false,
    supports: (id) => offersBlock(id, defaultHeadingLevels),
    image: true,
    ...options,
  });
}

const ids = (menu: ReturnType<typeof blockMenu>) =>
  menu.map((group) => group.map(({ id }) => id));

function submenu(menu: ReturnType<typeof blockMenu>, id: string) {
  const entry = menu.flat().find((item) => item.id === id);
  if (!entry || !isActionMenu(entry)) throw new Error(`No submenu ${id}`);
  return entry.sections.flatMap(({ actions }) => actions);
}

const everything = [
  ['turn', 'color'],
  ['duplicate', 'copy', 'moveUp', 'moveDown'],
  ['insert'],
  ['delete'],
];

describe('block menu', () => {
  test('text blocks offer everything', () => {
    const doc =
      'Top\nText\n# Heading\n- Item\n> Quote\n<toggle> Title\n  In\nEnd';
    const editor = editorWith(doc);
    for (const name of ['Text', 'Heading', 'Item', 'Quote', '<toggle>'])
      expect(ids(menuFor(editor, keysOf(editor, name)))).toEqual(everything);
  });

  test('rows that do not apply are left out', () => {
    const editor = editorWith('<table>\n<image>\n``` code\n<columns>\nEnd');
    const of = (name: string) => ids(menuFor(editor, keysOf(editor, name)));
    expect(of('<table>')).toEqual([
      ['duplicate', 'copy', 'moveDown'],
      ['insert'],
      ['delete'],
    ]);
    expect(of('<image>')[0]).toEqual([
      'duplicate',
      'copy',
      'moveUp',
      'moveDown',
    ]);
    expect(of('code')[0]).toEqual(['turn']);
    expect(of('<columns>')[0]).not.toContain('turn');
    expect(of('End').flat()).not.toContain('moveDown');
  });

  test('several blocks at once', () => {
    const editor = editorWith('A\n# B\n<table>');
    const menu = menuFor(editor, keysOf(editor, 'A', 'B', '<table>'));
    expect(ids(menu)).toEqual([
      ['turn', 'color'],
      ['duplicate', 'copy'],
      ['delete'],
    ]);
    expect(submenu(menu, 'turn').some(({ isActive }) => isActive)).toBe(false);
  });

  test('marks the current type and color', () => {
    const editor = editorWith('1. A');
    const keys = keysOf(editor, 'A');
    runBlockAction(editor, { keys }, 'text:accent');
    runBlockAction(editor, { keys }, 'highlight:warning');
    flush(editor);
    const menu = menuFor(editor, keys);
    const active = (id: string) =>
      submenu(menu, id)
        .filter(({ isActive }) => isActive)
        .map((action) => action.id);
    expect(active('turn')).toEqual(['turn:number']);
    expect(active('color')).toEqual(['text:accent', 'highlight:warning']);
    runBlockAction(editor, { keys }, 'text:default');
    flush(editor);
    expect(readBlockFacts(editor, keys).paint.color).toBe('');
  });

  test('host nodes and the built-in image decide what can be inserted', () => {
    const editor = editorWith('A');
    const menu = menuFor(editor, keysOf(editor, 'A'), {
      image: false,
      supports: (id) => id !== 'columns',
    });
    const inserts = submenu(menu, 'insert').map(({ id }) => id);
    expect(inserts).toContain('insert:table');
    expect(inserts).not.toContain('insert:image');
    expect(inserts).not.toContain('insert:columns');
  });

  test('labels and spoken names follow the language', () => {
    const editor = editorWith('A');
    const menu = menuFor(editor, keysOf(editor, 'A'), { messages: chinese });
    const heading = submenu(menu, 'insert').find(
      ({ id }) => id === 'insert:h2'
    );
    expect(heading?.label).toBe('标题 2');
    expect(heading?.name).toBe('在下方插入标题 2');
  });
});

describe('searching the block menu', () => {
  const editor = editorWith('A\nB');
  const search = (query: string, messages = english) =>
    searchBlockMenu(menuFor(editor, keysOf(editor, 'B'), { messages }), query)
      .flatMap(({ actions }) => actions)
      .map(({ id }) => id);

  test('looks inside every level', () => {
    expect(search('turn head')).toEqual([
      'turn:h1',
      'turn:h2',
      'turn:h3',
      'turn:h4',
    ]);
    expect(search('delete')).toEqual(['delete']);
    expect(search('nothing like this')).toEqual([]);
  });

  test('finds Chinese and English names in Chinese', () => {
    expect(search('转换 引用', chinese)).toEqual([
      'turn:quote',
      'turn:pullQuote',
    ]);
    expect(search('duplicate', chinese)).toEqual(['duplicate']);
    expect(search('green', chinese)).toEqual([
      'text:success',
      'highlight:success',
    ]);
  });
});

describe('running an action', () => {
  const run = (doc: string, name: string, id: string) => {
    const editor = editorWith(doc);
    runBlockAction(editor, { keys: keysOf(editor, name) }, id);
    flush(editor);
    const result = read(editor);
    undo(editor);
    expect(read(editor)).toBe(doc);
    return result;
  };

  test('inserts at the level of the block', () => {
    expect(run('A\nB', 'A', 'insert:h1')).toBe('A\n# \nB');
    expect(run('- A\n- B', 'A', 'insert:bullet')).toBe('- A\n-\n- B');
    expect(run('- A\n- B', 'A', 'insert:number')).toBe('- A\n1.\n- B');
    expect(run('- A\n- B', 'A', 'insert:paragraph')).toBe('- A\n_\n- B');
    expect(run('- A\n- B\nC', 'A', 'insert:table')).toBe(
      '- A\n- B\n<table>\nC'
    );
    expect(run('<toggle> T\n  A', 'A', 'insert:check')).toBe(
      '<toggle> T\n  A\n  [ ]'
    );
  });

  test('does nothing in a read-only document', () => {
    const editor = editorWith('A\nB');
    editor.setEditable(false);
    for (const id of ['delete', 'duplicate', 'moveDown', 'turn:h1'])
      runBlockAction(editor, { keys: keysOf(editor, 'A') }, id);
    flush(editor);
    expect(read(editor)).toBe('A\nB');
  });
});

test('copied blocks keep their list and nested items', () => {
  const editor = editorWith('1. A\n2. B\n  - B1\nC');
  const nodes = readBlocksJson(editor, keysOf(editor, 'B', 'C'));
  expect(nodes.map(({ type }) => type)).toEqual(['list', 'paragraph']);
  expect(nodes[0]).toMatchObject({ listType: 'number', start: 1 });
  const copy = editorWith('');
  const { root } = copy.getEditorState().toJSON();
  copy.setEditorState(
    copy.parseEditorState({ root: { ...root, children: nodes } })
  );
  expect(read(copy)).toBe('1. B\n  - B1\nC');
  expect(read(editor)).toBe('1. A\n2. B\n  - B1\nC');
});
