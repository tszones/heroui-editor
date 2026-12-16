import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { $createLinkNode, LinkNode } from '@lexical/link';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor,
  type LexicalEditor,
} from 'lexical';

import { registerAutoLink } from '../src/auto-link.ts';

function textEditor() {
  const editor = createEditor({
    nodes: [LinkNode, CodeNode],
    onError(error) {
      throw error;
    },
  });
  registerAutoLink(editor);
  return editor;
}

/** Replaces the paragraph text, which runs the same text transform as typing. */
function type(editor: LexicalEditor, text: string) {
  editor.update(
    () => {
      const paragraph = $createParagraphNode().append($createTextNode(text));
      $getRoot().clear().append(paragraph);
    },
    { discrete: true }
  );
}

function outline(editor: LexicalEditor) {
  return editor.read(() => {
    const paragraph = $getRoot().getFirstChild();
    const children =
      paragraph && 'getChildren' in paragraph ? paragraph.getChildren() : [];
    return children.map((node) => ({
      type: node.getType(),
      text: node.getTextContent(),
      url: node instanceof LinkNode ? node.getURL() : null,
    }));
  });
}

describe('auto link', () => {
  test('links a typed address once it is closed with a space', () => {
    const editor = textEditor();
    editor.update(() => $getRoot().clear().append($createParagraphNode()), {
      discrete: true,
    });
    type(editor, 'see https://example.com/docs ');
    expect(outline(editor)).toEqual([
      { type: 'text', text: 'see ', url: null },
      {
        type: 'link',
        text: 'https://example.com/docs',
        url: 'https://example.com/docs',
      },
      { type: 'text', text: ' ', url: null },
    ]);
  });

  test('leaves an open address alone while it is still being typed', () => {
    const editor = textEditor();
    type(editor, 'see https://example.com/docs');
    expect(outline(editor)).toEqual([
      { type: 'text', text: 'see https://example.com/docs', url: null },
    ]);
  });

  test('treats trailing prose punctuation as punctuation', () => {
    const editor = textEditor();
    type(editor, 'see https://example.com/docs, ');
    expect(outline(editor).some((node) => node.type === 'link')).toBe(false);
  });

  test('leaves non-web schemes and credentials alone', () => {
    const editor = textEditor();
    type(editor, 'call mailto:me@example.com ');
    expect(outline(editor).some((node) => node.type === 'link')).toBe(false);
  });
});

describe('auto link caret', () => {
  test('links an address that starts the paragraph', () => {
    const editor = textEditor();
    type(editor, 'https://example.com ');
    expect(outline(editor)).toEqual([
      {
        type: 'link',
        text: 'https://example.com',
        url: 'https://example.com',
      },
      { type: 'text', text: ' ', url: null },
    ]);
  });

  test('leaves the caret after the closing space', () => {
    const editor = textEditor();
    editor.update(
      () => {
        const paragraph = $createParagraphNode().append(
          $createTextNode('see https://example.com ')
        );
        $getRoot().clear().append(paragraph);
        paragraph.selectEnd();
      },
      { discrete: true }
    );
    editor.update(
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText('next');
      },
      { discrete: true }
    );
    expect(outline(editor)).toEqual([
      { type: 'text', text: 'see ', url: null },
      {
        type: 'link',
        text: 'https://example.com',
        url: 'https://example.com',
      },
      { type: 'text', text: ' next', url: null },
    ]);
  });

  test('keeps a selection that is not at the end of the text node', () => {
    const editor = textEditor();
    editor.update(
      () => {
        const text = $createTextNode('see https://example.com ');
        $getRoot().clear().append($createParagraphNode().append(text));
        text.select(0, 0);
      },
      { discrete: true }
    );
    expect(
      editor.read(() => {
        const selection = $getSelection();
        return $isRangeSelection(selection)
          ? [
              selection.anchor.getNode().getTextContent(),
              selection.anchor.offset,
            ]
          : null;
      })
    ).toEqual(['see ', 0]);
  });
});

describe('auto link boundaries', () => {
  test('does not link inside an existing link', () => {
    const editor = textEditor();
    editor.update(
      () => {
        const link = $createLinkNode('https://example.com/').append(
          $createTextNode('https://example.com/x ')
        );
        $getRoot().clear().append($createParagraphNode().append(link));
      },
      { discrete: true }
    );
    expect(outline(editor)).toHaveLength(1);
    expect(outline(editor)[0]?.type).toBe('link');
  });
});
