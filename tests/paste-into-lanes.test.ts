import { describe, expect, test } from 'bun:test';
import { $insertGeneratedNodes } from '@lexical/clipboard';
import {
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isTextNode,
  $parseSerializedNode,
} from 'lexical';
import { registerBlockPaste } from '../src/paste-commands.ts';
import { editorWith, flush, keysOf, read, text, undo } from './block-doc.ts';

/** Pastes blocks copied in an editor. The caret is behind `words`, or at `at`. */
function paste(source: string, words: string, copied: string, at?: number) {
  const editor = editorWith(source);
  registerBlockPaste(editor);
  const before = read(editor);
  const [key] = keysOf(editor, words);
  const { children } = editorWith(copied).getEditorState().toJSON().root;
  editor.update(
    () => {
      const line = $getNodeByKey(key);
      if ($isElementNode(line)) line.selectEnd();
      const word = $isElementNode(line) ? line.getFirstChild() : null;
      if ($isTextNode(word) && at !== undefined) word.select(at, at);
      const selection = $getSelection();
      const nodes = children.map((node) => $parseSerializedNode(node));
      if (selection) $insertGeneratedNodes(editor, nodes, selection);
    },
    { tag: 'history-push' }
  );
  flush(editor);
  const after = read(editor);
  undo(editor);
  expect(read(editor)).toBe(before);
  return after;
}

const kinds = [
  '- one\n- two',
  '[ ] one\n[ ] two',
  '# one\ntwo',
  '``` one',
  '<table>',
  '<image> A',
  '<hr>',
];
const columns = '<columns>\n  |\n    Left\n  |\n    Right';
const inside = (source: string) => source.replaceAll(/^/gm, '    ');

describe('blocks copied in the editor', () => {
  test.each(kinds)('stay what they are in a column: %p', (copied) => {
    expect(paste(columns, 'Left', copied)).toBe(
      `<columns>\n  |\n    Left\n${inside(copied)}\n  |\n    Right`
    );
  });

  test('go below the title of a card and a toggle', () => {
    for (const name of ['card', 'toggle'])
      expect(paste(`<${name}> Title\n  Body`, 'Body', '- one\n- two')).toBe(
        `<${name}> Title\n  Body\n  - one\n  - two`
      );
  });

  test('two paragraphs go on with the line and stay two', () => {
    expect(paste(columns, 'Left', 'one\ntwo', 2)).toBe(
      text(`
        <columns>
          |
            Leone
            twoft
          |
            Right`)
    );
  });

  test('stay text in a code block', () => {
    const code = '<columns>\n  |\n    ``` a\n  |\n    Right';
    expect(paste(code, 'a', '- one')).toBe(code.replace('a\n', 'aone\n'));
  });
});
