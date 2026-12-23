import { describe, expect, test } from 'bun:test';
import { $getRoot, createEditor, type LexicalEditor } from 'lexical';
import { FileText } from 'lucide-react';
import { takesFile } from '../src/command-files.ts';
import { readNotice, showNotice, watchNotice } from '../src/command-notice.ts';
import { defineCommand } from '../src/define-command.ts';
import { insertSavedDocument } from '../src/insert-saved-document.ts';
import { wordFiles } from '../src/word.ts';

const file = (name: string, type = '') => ({ name, type });
const saved = (...lines: string[]) =>
  JSON.stringify({
    root: {
      type: 'root',
      version: 1,
      children: lines.map((text) => ({
        type: 'paragraph',
        version: 1,
        children: [{ type: 'text', version: 1, text }],
      })),
    },
  });
const lines = (editor: LexicalEditor) =>
  editor.read(() =>
    $getRoot()
      .getChildren()
      .map((node) => node.getTextContent())
  );
const newEditor = () =>
  createEditor({
    onError(error) {
      throw error;
    },
  });
const insert = (editor: LexicalEditor, state: string) => {
  insertSavedDocument(editor, state);
  // Reading applies the update.
  return lines(editor);
};

describe('the files a command takes', () => {
  test('are written as for a file input', () => {
    expect(takesFile('.docx, .csv', file('Plan.DOCX'))).toBe(true);
    expect(takesFile('.docx', file('plan.docx.zip'))).toBe(false);
    expect(takesFile('image/*', file('a', 'image/png'))).toBe(true);
    expect(takesFile('image/*', file('image.txt', 'text/plain'))).toBe(false);
    expect(takesFile('text/csv', file('a', 'text/csv'))).toBe(true);
    expect(takesFile('', file('a'))).toBe(false);
  });

  test('are enough to reach it without a menu', () => {
    const options = {
      id: 'read',
      label: 'Read',
      icon: FileText,
      places: [],
      run: () => {},
    };
    expect(() => defineCommand(options)).toThrow('nobody can reach it');
    expect(defineCommand({ ...options, accept: '.csv' }).id).toBe('read');
  });

  test('of Word include the old format, to say what to do with it', () => {
    const { accept = '' } = wordFiles();
    for (const name of ['a.docx', 'a.docm', 'a.dotx', 'a.doc'])
      expect(takesFile(accept, file(name))).toBe(true);
    expect(takesFile(accept, file('a.pdf', 'application/pdf'))).toBe(false);
  });
});

describe('insertDocument', () => {
  test('fills an empty editor and adds to one with text', () => {
    const editor = newEditor();
    expect(insert(editor, saved('One', 'Two'))).toEqual(['One', 'Two']);
    editor.update(() => void $getRoot().getFirstChild()?.selectEnd());
    expect(insert(editor, saved('A', 'B'))).toEqual(['One', 'A', 'B', 'Two']);
  });

  test('changes nothing when a block is unknown', () => {
    const editor = newEditor();
    insert(editor, saved('Kept'));
    const state = JSON.parse(saved('New'));
    state.root.children.push({ type: 'poll', version: 1 });
    expect(() => insertSavedDocument(editor, state)).toThrow('no "poll" block');
    expect(lines(editor)).toEqual(['Kept']);
  });

  test('leaves a read-only editor alone', () => {
    const editor = newEditor();
    editor.setEditable(false);
    expect(insert(editor, saved('New'))).toEqual([]);
  });
});

test('a notice replaces the last one and stays with its editor', () => {
  const [editor, other] = [newEditor(), newEditor()];
  let calls = 0;
  const stop = watchNotice(editor, () => {
    calls += 1;
  });
  showNotice(editor, { text: 'Reading', tone: 'progress' });
  showNotice(editor, { text: 'Broken', tone: 'error' });
  expect(readNotice(editor)?.text).toBe('Broken');
  expect(readNotice(other)).toBeNull();
  stop();
  showNotice(editor, null);
  expect(calls).toBe(2);
});
