import { expect, test } from 'bun:test';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { AutoLinkNode, LinkNode } from '@lexical/link';
import { ListItemNode, ListNode, registerList } from '@lexical/list';
import { HeadingNode, QuoteNode, registerRichText } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  createEditor,
  type LexicalEditor,
  type NodeKey,
  UNDO_COMMAND,
} from 'lexical';
import {
  headingRules,
  linkRules,
  listRules,
  quoteRules,
  registerMarkdown,
} from '../src/block-markdown.ts';

const rules = [...headingRules, ...quoteRules, ...listRules, ...linkRules];

function setup() {
  const editor = createEditor({
    nodes: [
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      LinkNode,
      AutoLinkNode,
    ],
    onError(error) {
      throw error;
    },
  });
  registerRichText(editor);
  registerList(editor);
  registerHistory(editor, createEmptyHistoryState(), 0);
  editor.update(
    () => $getRoot().clear().append($createParagraphNode()).selectEnd(),
    { discrete: true }
  );
  return editor;
}

/** Types like a person, one key at a time, and returns the paragraphs used. */
function type(editor: LexicalEditor, text: string) {
  const keys = new Set<NodeKey>();
  for (const key of text)
    editor.update(
      () => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) throw new Error('No caret');
        if (key === '\n') selection.insertParagraph();
        else selection.insertText(key);
        keys.add(
          selection.anchor.getNode().getTopLevelElementOrThrow().getKey()
        );
      },
      { discrete: true }
    );
  return keys;
}

const saved = (editor: LexicalEditor) =>
  JSON.stringify(editor.getEditorState().toJSON().root);

const caret = (editor: LexicalEditor) =>
  editor.read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return null;
    const node = selection.anchor.getNode();
    return [node.getTextContent(), selection.anchor.offset];
  });

for (const text of [
  '# Hello\nworld',
  '## Two **bold** words',
  '> quoted',
  '- one',
  '3. three',
  'see [HeroUI](https://heroui.com) now',
  '`code` and *soft* words',
  'plain words, nothing to do.',
  '~~gone~~ words',
  '#no heading',
  '# 标题\n第二行 **重点** 结束',
])
  test(`typed before the shortcuts arrive: ${text.split('\n')[0]}`, () => {
    const ready = setup();
    registerMarkdown(ready, rules, new Set());
    type(ready, text);

    const waiting = setup();
    const typed = type(waiting, text);
    registerMarkdown(waiting, rules, typed);
    expect(saved(waiting)).toBe(saved(ready));
    expect(caret(waiting)).toEqual(caret(ready));

    type(waiting, '!');
    type(ready, '!');
    expect(saved(waiting)).toBe(saved(ready));
  });

for (const text of [
  '１．　正文',
  '1、 正文',
  '＃＃　标题',
  '》 引用',
  '＊＊文字＊＊',
  '｀abc｀',
  '·sum()·',
  '【文字】（https://example.org）',
])
  test(`loading after any marker character preserves ${text}`, () => {
    const ready = setup();
    registerMarkdown(ready, rules, new Set());
    type(ready, text);
    for (let i = 1; i <= text.length; i++) {
      const waiting = setup();
      const typed = type(waiting, text.slice(0, i));
      registerMarkdown(waiting, rules, typed);
      type(waiting, text.slice(i));
      // Reading both editors flushes any queued transform of the last key.
      expect(caret(waiting), String(i)).toEqual(caret(ready));
      expect(saved(waiting), String(i)).toBe(saved(ready));
    }
  });

test('the caret stays inside the words it was moved to', () => {
  const editor = setup();
  const typed = type(editor, '# Hello');
  editor.update(
    () => {
      const text = $getRoot().getAllTextNodes()[0];
      text.select(4, 4);
    },
    { discrete: true }
  );
  registerMarkdown(editor, rules, typed);
  expect(caret(editor)).toEqual(['Hello', 2]);
});

test('text that was there before is left alone', () => {
  const editor = setup();
  type(editor, '# From the server');
  const before = saved(editor);
  registerMarkdown(editor, rules, new Set());
  expect(saved(editor)).toBe(before);
});

test('undo takes the heading back', async () => {
  const editor = setup();
  const typed = type(editor, '# Hello');
  registerMarkdown(editor, rules, typed);
  expect(saved(editor)).toContain('"tag":"h1"');
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  await Promise.resolve();
  expect(saved(editor)).not.toContain('"tag":"h1"');
});

test('without a caret none appears', () => {
  const editor = setup();
  const typed = type(editor, '# Hello');
  editor.update(() => $setSelection(null), { discrete: true });
  registerMarkdown(editor, rules, typed);
  expect(saved(editor)).toContain('"tag":"h1"');
  expect(caret(editor)).toBeNull();
});
