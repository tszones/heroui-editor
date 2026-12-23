import { describe, expect, test } from 'bun:test';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isTextNode,
  createEditor,
} from 'lexical';
import { $readTextStyle } from '../src/text-style.ts';
import { setTextStyle } from '../src/text-style-command.ts';

type TestEditor = ReturnType<typeof editorWith>;

function editorWith(text = 'styled text') {
  const editor = createEditor({
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append($createParagraphNode().append($createTextNode(text)));
    },
    { discrete: true }
  );
  return editor;
}

function selectAll(editor: TestEditor) {
  editor.update(
    () => {
      const paragraph = $getRoot().getFirstChildOrThrow();
      if (!$isElementNode(paragraph)) throw new Error('Missing paragraph');
      const text = paragraph.getFirstChildOrThrow();
      if (!$isTextNode(text)) throw new Error('Missing text');
      text.select(0, text.getTextContentSize());
    },
    { discrete: true }
  );
}

/** `setTextStyle` batches its update, so the test waits for the flush. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function styleOf(editor: TestEditor) {
  return editor.read(() => {
    const paragraph = $getRoot().getFirstChildOrThrow();
    if (!$isElementNode(paragraph)) throw new Error('Missing paragraph');
    const text = paragraph.getFirstChildOrThrow();
    if (!$isTextNode(text)) throw new Error('Missing text');
    return text.getStyle();
  });
}

describe('inline text style', () => {
  test('writes size and color onto the selected characters', async () => {
    const editor = editorWith();
    selectAll(editor);
    setTextStyle(editor, { fontSize: '1.25rem', color: 'var(--accent)' });
    await flush();

    const style = styleOf(editor);
    expect(style).toContain('font-size: 1.25rem');
    expect(style).toContain('color: var(--accent)');
  });

  test('reads the style back from the caret', async () => {
    const editor = editorWith();
    selectAll(editor);
    setTextStyle(editor, {
      fontSize: '0.8125rem',
      backgroundColor: 'var(--warning-soft)',
    });
    await flush();

    editor.read(() => {
      const text = $readTextStyle();
      expect(text.fontSize).toBe('0.8125rem');
      expect(text.backgroundColor).toBe('var(--warning-soft)');
    });
  });

  test('an empty value removes the property again', async () => {
    const editor = editorWith();
    selectAll(editor);
    setTextStyle(editor, { fontSize: '1.5rem' });
    await flush();
    expect(styleOf(editor)).toContain('font-size');

    selectAll(editor);
    setTextStyle(editor, { fontSize: '' });
    await flush();
    expect(styleOf(editor)).not.toContain('font-size');
  });

  test('round trips fonts and removes only the family when reset to default', async () => {
    const editor = editorWith();
    selectAll(editor);
    setTextStyle(editor, {
      fontFamily: 'var(--font-serif, serif)',
      fontSize: '1.25rem',
    });
    await flush();
    expect(editor.read($readTextStyle).fontFamily).toBe(
      'var(--font-serif, serif)'
    );
    const saved = JSON.stringify(editor.getEditorState());
    const restored = editorWith();
    restored.setEditorState(restored.parseEditorState(saved));
    expect(styleOf(restored)).toContain(
      'font-family: var(--font-serif, serif)'
    );
    selectAll(restored);
    setTextStyle(restored, { fontFamily: '' });
    await flush();
    expect(styleOf(restored)).not.toContain('font-family');
    expect(styleOf(restored)).toContain('font-size: 1.25rem');
  });

  test('keeps the style out of read-only documents', async () => {
    const editor = editorWith();
    editor.setEditable(false);
    selectAll(editor);
    setTextStyle(editor, { color: 'var(--danger-soft-foreground)' });
    await flush();
    expect(styleOf(editor)).toBe('');
  });
});
