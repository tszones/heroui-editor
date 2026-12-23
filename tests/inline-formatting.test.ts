import { describe, expect, test } from 'bun:test';
import {
  $createLinkNode,
  $toggleLink,
  LinkNode,
  TOGGLE_LINK_COMMAND,
} from '@lexical/link';
import { registerRichText } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_EDITOR,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { toggleInlineFormat } from '../src/block-commands.ts';
import { clearInlineFormatting } from '../src/clear-formatting.ts';
import { exportMarkdown } from '../src/document-io.ts';
import { $pasteWebUrl } from '../src/link-paste.ts';

function setup() {
  const editor = createEditor({
    nodes: [LinkNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(() => $getRoot().append($createParagraphNode()).selectEnd(), {
    discrete: true,
  });
  return editor;
}

function paste(editor: LexicalEditor, value: string) {
  let handled = false;
  editor.update(
    () => {
      handled = $pasteWebUrl(editor, value);
    },
    { discrete: true }
  );
  return handled;
}

const url = 'https://example.org/notes';

describe('paste a link', () => {
  test('links a single address and leaves the caret outside the link', () => {
    const editor = setup();
    expect(paste(editor, url)).toBe(true);
    editor.update(
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText(' afterwards');
      },
      { discrete: true }
    );
    expect(exportMarkdown(editor)).toBe(
      '[' + url + '](' + url + ') afterwards'
    );
  });

  test('links selected words without losing their formatting', () => {
    const editor = setup();
    editor.registerCommand(
      TOGGLE_LINK_COMMAND,
      (value) => {
        if (typeof value !== 'string') return false;
        $toggleLink(value);
        return true;
      },
      COMMAND_PRIORITY_EDITOR
    );
    editor.update(
      () => {
        const node = $createTextNode('guide').toggleFormat('bold');
        $getRoot().clear().append($createParagraphNode().append(node));
        node.select(0, 5);
      },
      { discrete: true }
    );
    expect(paste(editor, url)).toBe(true);
    expect(exportMarkdown(editor)).toContain('**guide**');
    expect(exportMarkdown(editor)).toContain('(' + url + ')');
  });

  test('leaves ordinary text, other schemes and read-only documents alone', () => {
    const editor = setup();
    expect(paste(editor, url + ' is the guide')).toBe(false);
    expect(paste(editor, 'file:///notes')).toBe(false);
    expect(paste(editor, 'https://')).toBe(false);
    editor.setEditable(false);
    expect(paste(editor, url)).toBe(false);
  });
});

test('clear formatting keeps a link and the unselected characters', () => {
  const editor = setup();
  editor.update(
    () => {
      const node = $createTextNode('abc').toggleFormat('bold');
      const link = $createLinkNode(url).append(node);
      $getRoot().clear().append($createParagraphNode().append(link));
      node.select(1, 2);
    },
    { discrete: true }
  );
  clearInlineFormatting(editor);
  const nodes = editor.read(() =>
    $getRoot()
      .getAllTextNodes()
      .map((node) => [node.getTextContent(), node.hasFormat('bold')])
  );
  expect(nodes).toEqual([
    ['a', true],
    ['b', false],
    ['c', true],
  ]);
  expect(exportMarkdown(editor)).toContain('(' + url + ')');
});

test('superscript and subscript are exclusive and both allow highlighting', () => {
  const editor = setup();
  const dispose = registerRichText(editor);
  try {
    editor.update(
      () => {
        const node = $createTextNode('2');
        $getRoot().clear().append($createParagraphNode().append(node));
        node.select(0, 1);
      },
      { discrete: true }
    );
    const has = (format: 'superscript' | 'subscript' | 'highlight') =>
      editor.read(() => $getRoot().getAllTextNodes()[0].hasFormat(format));
    toggleInlineFormat(editor, 'superscript');
    expect(has('superscript')).toBe(true);
    toggleInlineFormat(editor, 'subscript');
    toggleInlineFormat(editor, 'highlight');
    expect(has('superscript')).toBe(false);
    expect(has('subscript')).toBe(true);
    expect(has('highlight')).toBe(true);
    expect(exportMarkdown(editor)).toBe('==2==');
  } finally {
    dispose();
  }
});
