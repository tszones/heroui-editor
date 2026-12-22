import { describe, expect, test } from 'bun:test';
import {
  $createCodeNode,
  $isCodeHighlightNode,
  $isCodeNode,
} from '@lexical/code';
import {
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
} from 'lexical';
import { registerCodeColors } from '../src/code-colors.ts';
import { registerDocumentChanges } from '../src/editor-changes.ts';
import { registerPlainCode } from '../src/plain-code.ts';
import { fullEditor } from './reader-editor.ts';

const source = 'const a = 1;\n\tif (a) {}\n';

function codeEditor(text = source) {
  const editor = fullEditor();
  registerPlainCode(editor);
  editor.update(
    () => {
      const code = $createCodeNode('javascript').append($createTextNode(text));
      $getRoot().clear().append(code);
      code.getFirstChildOrThrow().selectStart();
    },
    { discrete: true }
  );
  return editor;
}

const readCode = (editor: LexicalEditor) =>
  editor.read(() => {
    const code = $getRoot().getFirstChildOrThrow();
    if (!$isCodeNode(code)) throw new Error('not a code block');
    return {
      text: code.getTextContent(),
      kinds: code.getChildren().map((node) => node.getType()),
      colors: code
        .getChildren()
        .flatMap((node) =>
          $isCodeHighlightNode(node) ? [node.getHighlightType()] : []
        )
        .filter(Boolean),
    };
  });

describe('code before its colors arrive', () => {
  test('is split into the nodes Tab and indent expect', () => {
    const editor = codeEditor();
    const { text, kinds, colors } = readCode(editor);
    expect(text).toBe(source);
    expect(kinds).toEqual([
      'code-highlight',
      'linebreak',
      'tab',
      'code-highlight',
      'linebreak',
    ]);
    expect(colors).toEqual([]);
  });

  test('keeps the caret where the writer left it', () => {
    const editor = codeEditor('');
    editor.update(
      () => {
        const code = $getRoot().getFirstChildOrThrow();
        const node = $createTextNode('let x');
        if ($isCodeNode(code)) code.clear().append(node);
        node.select(3, 3);
      },
      { discrete: true }
    );
    editor.read(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) throw new Error('no caret');
      expect(selection.anchor.offset).toBe(3);
      expect($isCodeHighlightNode(selection.anchor.getNode())).toBe(true);
    });
  });
});

describe('late colors', () => {
  test('color the block without reporting an edit', async () => {
    const editor = codeEditor();
    let changes = 0;
    const stop = registerDocumentChanges(editor, () => ({
      onChange: () => changes++,
    }));
    const stopColors = registerCodeColors(editor);
    await Promise.resolve();
    const { text, colors } = readCode(editor);
    expect(text).toBe(source);
    expect(colors).toContain('keyword');
    expect(changes).toBe(0);
    stopColors();
    stop();
  });
});

describe('colors that arrive while somebody writes', () => {
  const type = (editor: LexicalEditor, text: string) =>
    editor.update(
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText(text);
      },
      { discrete: true }
    );

  test.each([
    ['at the end', 'a()\n', 2],
    ['between two others', 'a()\n\nc()', 2],
  ])('leave the caret on an empty line %s', (_, text, child) => {
    const editor = codeEditor(text);
    editor.update(
      () => {
        const code = $getRoot().getFirstChildOrThrow();
        if ($isCodeNode(code)) code.select(child, child);
      },
      { discrete: true }
    );
    registerCodeColors(editor);
    type(editor, 'b()');
    expect(readCode(editor).text).toBe(text.replace('\n', '\nb()'));
  });

  test('leave a selection over several lines as it was', () => {
    const editor = codeEditor('a()\nb()\nc()');
    editor.update(
      () => {
        const code = $getRoot().getFirstChildOrThrow();
        if (!$isCodeNode(code)) return;
        const [first, , second] = code.getChildren();
        const selection = first.selectStart();
        selection.focus.set(second.getKey(), 3, 'text');
      },
      { discrete: true }
    );
    registerCodeColors(editor);
    expect(editor.read(() => $getSelection()?.getTextContent())).toBe(
      'a()\nb()'
    );
  });
});
