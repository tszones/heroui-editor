import { expect, test } from 'bun:test';
import { $createCodeNode, CodeNode, $isCodeNode } from '@lexical/code';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  COMPOSITION_END_TAG,
  createEditor,
  HISTORIC_TAG,
  KEY_ENTER_COMMAND,
  PASTE_TAG,
} from 'lexical';
import { setAllowedBlocks } from '../src/block-access.ts';
import {
  $readMarkdown,
  codeRules,
  markdownOf,
  registerMarkdown,
} from '../src/block-markdown.ts';
import { watchEarlyTyping } from '../src/early-typing.ts';
import { registerTyping } from '../src/lane-shortcuts.ts';
import { typingRules } from '../src/markdown-limits.ts';

function setup(kind: 'full' | 'blocks' = 'full', code = true) {
  const editor = createEditor({
    nodes: [CodeNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(() => $getRoot().append($createParagraphNode()).selectEnd(), {
    discrete: true,
  });
  if (kind === 'full' && !code) setAllowedBlocks(editor, []);
  if (code) watchEarlyTyping(editor, { code: $createCodeNode }).finish();
  if (kind === 'full') {
    registerTyping(editor, typingRules(editor, codeRules));
  } else registerMarkdown(editor, code ? codeRules : [], new Set());
  const insert = (value: string, tag?: string) =>
    editor.update(
      () => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) throw new Error('Missing caret');
        selection.insertText(value);
      },
      { discrete: true, tag }
    );
  const type = (value: string) => {
    for (const char of value) insert(char);
  };
  const enter = () => editor.dispatchCommand(KEY_ENTER_COMMAND, null);
  const markdown = () => markdownOf(editor.getEditorState(), codeRules, editor);
  const isCode = () =>
    editor.read(() => $isCodeNode($getRoot().getFirstChild()));
  return { editor, type, insert, enter, markdown, isCode };
}

for (const kind of ['full', 'blocks'] as const) {
  for (const marker of ['```', '···']) {
    test(`${kind}: ${marker} waits for space and keeps the caret inside code`, () => {
      const t = setup(kind);
      t.type(marker);
      expect(t.isCode()).toBe(false);
      t.type(' ');
      expect(t.isCode()).toBe(true);
      t.type('··· x');
      expect(t.markdown()).toBe('```\n··· x\n```');
    });

    test(`${kind}: ${marker} with a language accepts Enter after one input`, () => {
      const t = setup(kind);
      t.insert(marker);
      t.type('js');
      expect(t.enter()).toBe(true);
      t.type('let x');
      expect(t.markdown()).toBe('```js\nlet x\n```');
    });

    test(`${kind}: without code blocks ${marker} stays text`, () => {
      const t = setup(kind, false);
      t.type(marker + ' ');
      expect(t.isCode()).toBe(false);
      expect(t.enter()).toBe(false);
    });
  }
}

test('a committed composition can include the confirming space', () => {
  const t = setup();
  t.insert('···ts ', COMPOSITION_END_TAG);
  expect(t.isCode()).toBe(true);
  t.type('x');
  expect(t.markdown()).toBe('```ts\nx\n```');
});

test('only a new, standalone paragraph marker starts code', () => {
  for (const value of [
    '·',
    '··',
    '····',
    '张三·李四',
    '等等···',
    '……',
    '...',
    '·`·',
    '···正文',
  ]) {
    const t = setup();
    t.type(value);
    expect(t.enter()).toBe(false);
    t.type(' ');
    expect(t.isCode()).toBe(false);
  }
  const t = setup();
  t.type('body');
  t.editor.update(() => $getRoot().selectStart(), { discrete: true });
  t.type('··· ');
  expect(t.markdown()).toBe('··· body');
});

test('pasting, restoring or importing a fence does not arm the shortcut', () => {
  for (const tag of [PASTE_TAG, HISTORIC_TAG, 'import']) {
    const t = setup();
    if (tag === 'import')
      t.editor.update(
        () => {
          $readMarkdown('···js', codeRules);
          $getRoot().selectEnd();
        },
        { discrete: true }
      );
    else t.insert('···js', tag);
    expect(t.markdown()).toBe('···js');
    expect(t.enter()).toBe(false);
    t.type(' ');
    expect(t.isCode()).toBe(false);
  }
});

test('a candidate Enter does not consume the marker or the next Enter', () => {
  const t = setup();
  t.type('···');
  const candidates: Partial<KeyboardEvent>[] = [
    { keyCode: 229 },
    { isComposing: true },
  ];
  for (const event of candidates) {
    const handled = t.editor.dispatchCommand(
      KEY_ENTER_COMMAND,
      event as KeyboardEvent
    );
    expect(handled).toBe(false);
    expect(t.isCode()).toBe(false);
  }
  expect(t.enter()).toBe(true);
  expect(t.isCode()).toBe(true);
});

test('read-only editor does not confirm a pending marker', () => {
  const t = setup();
  t.type('···');
  t.editor.setEditable(false);
  expect(t.enter()).toBe(false);
  expect(t.isCode()).toBe(false);
});
