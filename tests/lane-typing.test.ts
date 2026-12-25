import { describe, expect, test } from 'bun:test';
import { $createCodeNode } from '@lexical/code';
import { CHECK_LIST, CODE, TRANSFORMERS } from '@lexical/markdown';
import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  INSERT_PARAGRAPH_COMMAND,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
  PASTE_TAG,
} from 'lexical';
import { $blocksByKey, $acceptsBlockShortcut } from '../src/block-tree.ts';
import { setBlockType } from '../src/block-type-command.ts';
import { readBlockType } from '../src/clear-formatting.ts';
import { horizontalRuleTransformer } from '../src/horizontal-rule-markdown.ts';
import { watchEarlyTyping } from '../src/early-typing.ts';
import { codeTransformer } from '../src/markdown-code.ts';
import {
  registerLaneShortcuts,
  registerTyping,
} from '../src/lane-shortcuts.ts';
import { $readSlashMatch } from '../src/slash-menu-rule.ts';
import { editorWith, flush, keysOf, read, text, undo } from './block-doc.ts';

const rules = [horizontalRuleTransformer, CHECK_LIST, ...TRANSFORMERS];

/** The columns with `Left` as the line that has the caret at its end. */
function open(source: string, name = 'Left'): LexicalEditor {
  const editor = editorWith(source);
  registerLaneShortcuts(editor, rules);
  const [key] = keysOf(editor, name);
  editor.update(
    () => {
      const [block] = $blocksByKey([key]);
      block.selectEnd();
    },
    { discrete: true }
  );
  return editor;
}

function openTitle(source: string): LexicalEditor {
  const editor = open(source, 'Body');
  editor.update(() => $getRoot().getFirstDescendant()?.selectEnd(), {
    discrete: true,
  });
  return editor;
}

function insert(editor: LexicalEditor, value: string, tag?: string): void {
  editor.update(
    () => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) selection.insertText(value);
    },
    { discrete: true, tag }
  );
  flush(editor);
}

const type = (editor: LexicalEditor, value: string) => {
  for (const letter of value) insert(editor, letter);
};

function clear(editor: LexicalEditor): void {
  editor.update(
    () => {
      const selection = $getSelection();
      const node = $isRangeSelection(selection) && selection.anchor.getNode();
      if (node) node.getParent()?.clear().select();
    },
    { discrete: true }
  );
}

function enter(editor: LexicalEditor): void {
  const event = { preventDefault() {}, shiftKey: false } as KeyboardEvent;
  editor.update(
    () => {
      if (!editor.dispatchCommand(KEY_ENTER_COMMAND, event))
        editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined);
    },
    { discrete: true }
  );
  flush(editor);
}

const columns = (left: string) =>
  text(`
    <columns>
      |
        ${left}
      |
        Right
  `);

function typed(value: string, source = columns('Left')): string {
  const editor = open(source);
  clear(editor);
  type(editor, value);
  return read(editor);
}

test('a cell takes typed headings, lists, quotes and fences in either script', () => {
  for (const [mark, kind] of [
    ['# ', 'heading'],
    ['＃　', 'heading'],
    ['- ', 'list'],
    ['－　', 'list'],
    ['1、 ', 'list'],
    ['【】 ', 'list'],
    ['》 ', 'quote'],
    ['```js ', 'code'],
    ['···js ', 'code'],
  ]) {
    const editor = editorWith('<table>');
    watchEarlyTyping(
      editor,
      { code: $createCodeNode },
      $acceptsBlockShortcut
    ).finish();
    registerTyping(
      editor,
      rules.map((rule) => (rule === CODE ? codeTransformer : rule))
    );
    editor.update(() => $getRoot().getFirstDescendant()?.selectEnd(), {
      discrete: true,
    });
    type(editor, mark + 'One');
    const cell = editor.read(() =>
      $getRoot()
        .getFirstDescendant()
        ?.getParents()
        .find((n) => n.getType() === 'tablecell')
    );
    expect(editor.read(() => cell?.getTextContent())).toBe('One');
    expect(
      editor.read(() => cell?.getFirstChild()?.getType()),
      mark
    ).toBe(kind);
  }
});

describe('typing in a column', () => {
  test('Markdown marks turn the line into a block', () => {
    for (const mark of ['# ', '### ', '- ', '1. ', '> ', '[ ] '])
      expect([mark, typed(`${mark}One`)]).toEqual([
        mark,
        columns(`${mark}One`),
      ]);
  });

  test('cards and sections take them in the body', () => {
    for (const layout of ['card', 'toggle'])
      expect(typed('- One', text(`<${layout}> Title\n  Left`))).toBe(
        text(`<${layout}> Title\n  - One`)
      );
  });

  test('a title stays text', () => {
    const editor = openTitle('<card> Left\n  Body');
    clear(editor);
    type(editor, '- One');
    const [first] = read(editor).split('\n');
    expect(first).toBe('<card> - One');
  });

  test('Enter after ``` and --- makes code and a divider', () => {
    const editor = open(columns('Left'));
    clear(editor);
    type(editor, '```js');
    enter(editor);
    type(editor, 'x');
    expect(read(editor)).toBe(columns('``` x'));
    const other = open(columns('Left'));
    clear(other);
    type(other, '---');
    enter(other);
    type(other, 'x');
    expect(read(other)).toBe(columns('<hr>\n        x'));
  });

  test('marks in the middle of a line or in pasted text stay text', () => {
    const editor = open(columns('Left'));
    type(editor, ' - ');
    expect(read(editor)).toContain('Left - ');
    clear(editor);
    insert(editor, '- One', PASTE_TAG);
    expect(readType(editor)).toBe('paragraph');
  });

  test('undo gives the typed mark back', () => {
    const editor = open(columns('Left'));
    clear(editor);
    type(editor, '- ');
    expect(readType(editor)).toBe('bullet');
    undo(editor);
    expect(readType(editor)).toBe('paragraph');
  });
});

const readType = (editor: LexicalEditor) => editor.read(readBlockType);

describe('lists in a column', () => {
  test('Enter in an empty entry ends the list', () => {
    const editor = open(columns('- Left'));
    enter(editor);
    enter(editor);
    type(editor, 'After');
    expect(read(editor)).toBe(columns('- Left\n        After'));
  });

  test('entries below go on counting', () => {
    const editor = open(columns('1. Left\n        2. Low'));
    enter(editor);
    enter(editor);
    type(editor, 'Between');
    expect(read(editor)).toBe(
      columns('1. Left\n        Between\n        2. Low')
    );
  });
});

describe('the block type in a column', () => {
  test('changes the line, and the toolbar shows it', () => {
    const editor = open(columns('Left'));
    setBlockType(editor, 'h2');
    flush(editor);
    expect(read(editor)).toBe(columns('## Left'));
    expect(readType(editor)).toBe('h2');
    setBlockType(editor, 'bullet');
    flush(editor);
    expect(read(editor)).toBe(columns('- Left'));
    expect(readType(editor)).toBe('bullet');
  });

  test('a title keeps its type', () => {
    const source = '<card> Left\n  Body';
    const editor = openTitle(source);
    setBlockType(editor, 'h2');
    flush(editor);
    expect(read(editor)).toBe(source);
  });
});

test('the slash menu opens in a column', () => {
  const editor = open(columns('Left'));
  clear(editor);
  type(editor, '/head');
  expect(editor.read(() => $readSlashMatch({} as never))?.query).toBe('head');
});
