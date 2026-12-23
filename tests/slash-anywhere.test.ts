import { expect, test } from 'bun:test';
import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  type LexicalEditor,
} from 'lexical';
import { Smile } from 'lucide-react';
import { registerHorizontalRule } from '../src/horizontal-rule.ts';
import { $insertDivider } from '../src/horizontal-rule-insert.ts';
import {
  runSlashItem,
  type SlashItem,
  slashItems,
} from '../src/slash-menu-items.ts';
import { slashMenuRule } from '../src/slash-menu-rule.ts';
import { TriggerMenuController } from '../src/trigger-menu-controller.ts';
import { $write, editorWith, flush, read, undo } from './block-doc.ts';

const status: SlashItem = {
  id: 'status',
  label: 'Status',
  hint: '',
  icon: Smile,
  isInline: true,
  run() {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.insertText('[done]');
  },
};

/** `|` in the source is the caret. */
function open(source: string) {
  const editor = editorWith('_');
  registerHorizontalRule(editor, $insertDivider);
  const controller = new TriggerMenuController(
    editor,
    [
      slashMenuRule(
        [...slashItems, status],
        (item) => runSlashItem(editor, item, () => {}),
        'Insert block'
      ),
    ],
    'menu'
  );
  controller.subscribe(() => {});
  editor.update(() => $write(source), { discrete: true });
  $placeCaret(editor);
  return { editor, controller };
}

function $placeCaret(editor: LexicalEditor) {
  editor.update(
    () => {
      const node = $getRoot()
        .getAllTextNodes()
        .find((candidate) => candidate.getTextContent().includes('|'));
      if (!node) throw new Error('The document has no | mark');
      const at = node.getTextContent().indexOf('|');
      node.spliceText(at, 1, '', true);
      if (node.getTextContent()) return;
      const line = node.getParentOrThrow();
      node.remove();
      line.selectStart();
    },
    { discrete: true }
  );
}

/** One character at a time, as from a keyboard. */
function type(editor: LexicalEditor, value: string) {
  for (const char of value)
    editor.update(
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText(char);
      },
      { discrete: true }
    );
}

/** The document with `|` at the caret. */
function withCaret(editor: LexicalEditor): string {
  type(editor, '|');
  return read(editor);
}

type Opened = ReturnType<typeof open>;
const ids = ({ controller }: Opened) =>
  controller.getSnapshot()?.items.map(({ id }) => id) ?? null;

function choose(source: string, typed: string, id: string): string {
  const opened = open(source);
  type(opened.editor, typed);
  const item = opened.controller
    .getSnapshot()
    ?.items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`no ${id} for ${typed}: ${ids(opened)}`);
  opened.controller.select(item);
  flush(opened.editor);
  return withCaret(opened.editor);
}

test('the menu opens in the middle of a sentence, in lists, headings, quotes and titles', () => {
  for (const source of [
    '看这里 |后面还有字',
    '- 一条 |',
    '- |',
    '# 标题 |',
    '> 引用 |',
    '<toggle> 标题 |\n  正文',
    '<callout>\n  提示 |',
  ]) {
    const opened = open(source);
    type(opened.editor, '/tab');
    expect(ids(opened), source).toEqual(['table']);
  }
});

test('a slash that belongs to the text opens nothing', () => {
  for (const typed of [
    'and/or',
    'see https://example.com/table',
    '12/24/2026',
    '2026/12/23',
    'km/h',
    'this / that',
    '男/女',
    '登录页/表格',
    'usr/table',
    '3 / 4',
  ]) {
    const opened = open('字 |');
    let seen = '';
    for (const char of typed) {
      type(opened.editor, char);
      // The space in `this / that` closes what the slash opened.
      if (opened.controller.getSnapshot()) seen += char;
    }
    expect(seen.replace('/', ''), typed).toBe('');
    expect(opened.controller.getSnapshot(), typed).toBeNull();
  }
});

test('no menu in code, and none after a click or an arrow key into old text', () => {
  const code = open('``` a |');
  type(code.editor, '/tab');
  expect(ids(code)).toBeNull();
  const old = open('见 /tab 里|');
  old.editor.update(() => $getRoot().getAllTextNodes()[0]?.select(6, 6), {
    discrete: true,
  });
  expect(ids(old)).toBeNull();
  type(old.editor, 'l');
  expect(ids(old)).toEqual(['table']);
});

test('Escape keeps the menu closed while the word goes on', () => {
  const opened = open('见 |');
  type(opened.editor, '/tab');
  expect(ids(opened)).toEqual(['table']);
  opened.controller.close(true);
  type(opened.editor, 'l');
  expect(ids(opened)).toBeNull();
  type(opened.editor, ' /tab');
  expect(ids(opened)).toEqual(['table']);
});

test('two words still find an item', () => {
  const opened = open('见 |');
  type(opened.editor, '/heading ');
  expect(ids(opened)?.slice(0, 2)).toEqual(['h1', 'h2']);
  type(opened.editor, '2');
  expect(ids(opened)).toEqual(['h2']);
});

const results: [string, string, string, string][] = [
  // The sentence stays whole and the new block goes below it.
  ['前半 |后半\n下一段', '/tab', 'table', '前半 后半\n<table>\n下一段'],
  ['前半 |后半\n下一段', '/div', 'divider', '前半 后半\n<hr>\n|下一段'],
  ['前半 |后半\n下一段', '/heading 2', 'h2', '前半 后半\n## |\n下一段'],
  ['前半 |后半', '/bull', 'bullet', '前半 后半\n- |'],
  ['前半 |', '/code', 'code', '前半 \n``` |'],
  ['# 标题 |\n正文', '/text', 'paragraph', '# 标题 \n|\n正文'],
  // With nothing before it, the line itself changes or the block goes above.
  ['|整行', '/heading 2', 'h2', '## |整行'],
  ['|整行', '/div', 'divider', '<hr>\n|整行'],
  ['|', '/heading 2', 'h2', '## |'],
  // Lists: another entry, or a block between two entries.
  ['- 一 |\n- 二', '/check', 'check', '- 一\n[ ] |\n- 二'],
  ['- 一 |\n- 二', '/bull', 'bullet', '- 一\n- |\n- 二'],
  ['1. 一 |\n2. 二', '/heading 2', 'h2', '1. 一\n## |\n2. 二'],
  ['1. 一 |\n2. 二', '/tab', 'table', '1. 一\n<table>\n2. 二'],
  // A title keeps its one line; the block goes below it.
  ['<toggle> 题 |\n  正文', '/heading 2', 'h2', '<toggle> 题\n  ## |\n  正文'],
  ['<toggle> |', '/tab', 'table', '<toggle>\n  <table>\n  _'],
  // What stands in a sentence goes to the caret and touches nothing else.
  ['前半 |后半', '/sta', 'status', '前半 [done]|后半'],
  ['- 一 |二', '/sta', 'status', '- 一 [done]|二'],
];

for (const [source, typed, id, expected] of results)
  test(`${typed} in "${source.replaceAll('\n', ' ⏎ ')}"`, () => {
    // The caret of a table is in its first cell, which the text form hides.
    expect(choose(source, typed, id)).toBe(expected);
  });

test('one undo takes the choice back and leaves the menu closed', () => {
  const opened = open('前半 |后半');
  type(opened.editor, '/tab');
  opened.controller.select();
  flush(opened.editor);
  undo(opened.editor);
  expect(read(opened.editor)).toBe('前半 /tab后半');
  expect(ids(opened)).toBeNull();
});

test('a cell takes what fits into it', () => {
  const opened = open('|');
  const { editor } = opened;
  type(editor, '/tab');
  opened.controller.select();
  flush(editor);
  type(editor, '格 /');
  const offered = ids(opened) ?? [];
  expect(offered).toContain('bullet');
  expect(offered).toContain('image');
  expect(offered).toContain('status');
  for (const id of ['table', 'columns', 'card', 'collapsible', 'callout'])
    expect(offered).not.toContain(id);
  expect(editor.read(() => $isTextNode($getSelection()?.getNodes()[0]))).toBe(
    true
  );
});
