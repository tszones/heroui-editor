import { describe, expect, test } from 'bun:test';
import { $isListNode, type ListNode } from '@lexical/list';
import { $getRoot, type LexicalEditor } from 'lexical';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import { registerListNumbering } from '../src/list-numbering.ts';
import {
  $getListNumbering,
  type ListNumberingChange,
} from '../src/list-numbering-commands.ts';
import { $setListNumbering } from '../src/list-numbering-set.ts';
import { renderDocumentHtml } from '../src/reader.tsx';
import { fullEditor } from './reader-editor.ts';

const $lists = () => $getRoot().getChildren().filter($isListNode);

function open(markdown: string): LexicalEditor {
  const editor = fullEditor();
  registerListNumbering(editor);
  importMarkdown(editor, markdown);
  return editor;
}

const read = (editor: LexicalEditor) =>
  editor.read(() => $lists().map((list) => $getListNumbering(list)));
const starts = (editor: LexicalEditor) =>
  read(editor).map(({ start }) => start);

function change(
  editor: LexicalEditor,
  index: number,
  next: ListNumberingChange
) {
  editor.update(() => $setListNumbering($lists()[index] as ListNode, next), {
    discrete: true,
  });
}

const two = '1. One\n2. Two\n\nText\n\n1. Three\n2. Four\n\nMore\n\n1. Five';

describe('continue the previous list', () => {
  test('counts on, and follows later edits', () => {
    const editor = open(two);
    change(editor, 1, { continued: true });
    change(editor, 2, { continued: true });
    expect(starts(editor)).toEqual([1, 3, 5]);

    editor.update(() => $lists()[0]?.getFirstChild()?.remove(), {
      discrete: true,
    });
    expect(starts(editor)).toEqual([1, 2, 4]);

    change(editor, 0, { start: 10 });
    expect(starts(editor)).toEqual([10, 11, 13]);
  });

  test('starts at 1 again when the list before it is gone', () => {
    const editor = open(two);
    change(editor, 1, { continued: true });
    editor.update(() => $lists()[0]?.remove(), { discrete: true });
    expect(starts(editor)).toEqual([1, 1]);
    expect(read(editor)[0]).toMatchObject({ canContinue: false });
  });

  test('takes over the style, and a new start number ends it', () => {
    const editor = open(two);
    change(editor, 0, { style: 'a' });
    change(editor, 1, { continued: true });
    expect(read(editor)[1]).toEqual({
      style: 'a',
      start: 3,
      continued: true,
      canContinue: true,
    });
    change(editor, 1, { start: 7 });
    expect(read(editor)[1]).toMatchObject({ start: 7, continued: false });
    change(editor, 0, { start: 4 });
    expect(starts(editor)).toEqual([4, 7, 1]);
  });

  test('has no effect without a list before it', () => {
    const editor = open('1. One');
    change(editor, 0, { continued: true });
    expect(read(editor)[0]).toMatchObject({ start: 1, continued: false });
  });

  test('a nested list does not count as an item', () => {
    const editor = open('1. One\n    1. Inner\n2. Two\n\nText\n\n1. Three');
    change(editor, 1, { continued: true });
    expect(starts(editor)).toEqual([1, 3]);
  });
});

test('a list without settings is saved exactly as before', () => {
  const editor = open('3. Three\n4. Four');
  const [list] = editor.getEditorState().toJSON().root.children;
  expect(list).toMatchObject({ type: 'list', start: 3 });
  expect(list).not.toHaveProperty('$');
});

test('settings survive saving and opening', () => {
  const editor = open(two);
  change(editor, 0, { style: 'I' });
  change(editor, 1, { continued: true });
  const saved = JSON.parse(JSON.stringify(editor.getEditorState()));
  const reopened = fullEditor(saved);
  registerListNumbering(reopened);
  expect(read(reopened)).toEqual(read(editor));
});

test('the reader shows the style and the number', () => {
  const editor = open(two);
  change(editor, 0, { style: 'i', start: 4 });
  const html = renderDocumentHtml(editor.getEditorState().toJSON());
  expect(html).toContain('type="i"');
  expect(html).toContain('start="4"');
});

test('a damaged value falls back to numbers', () => {
  const editor = open('1. One');
  const saved = JSON.parse(JSON.stringify(editor.getEditorState()));
  saved.root.children[0].$ = { numbering: 'x" onclick="' };
  expect(read(fullEditor(saved))[0]).toMatchObject({ style: '1' });
  expect(renderDocumentHtml(saved)).not.toContain('onclick');
});

test('Markdown keeps the start number', () => {
  const editor = open('1. One');
  change(editor, 0, { start: 5, style: 'a' });
  expect(exportMarkdown(editor)).toBe('5. One');
});
