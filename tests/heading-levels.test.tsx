import { afterEach, describe, expect, test } from 'bun:test';
import { registerMarkdownShortcuts } from '@lexical/markdown';
import { $isHeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { registerBlockShortcuts } from '../src/block-shortcuts.ts';
import {
  bindHeadingLevels,
  type HeadingLevel,
  offersBlock,
} from '../src/heading-levels.ts';
import { importMarkdown, markdownTransformers } from '../src/index.ts';
import { fullEditor } from './reader-editor.ts';

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function setup(levels?: readonly HeadingLevel[]): LexicalEditor {
  const editor = fullEditor();
  bindHeadingLevels(editor, { current: levels });
  stops.push(registerMarkdownShortcuts(editor, markdownTransformers));
  stops.push(registerBlockShortcuts(editor));
  editor.update(
    () => {
      const block = $createParagraphNode();
      $getRoot().clear().append(block);
      block.select();
    },
    { discrete: true }
  );
  return editor;
}

const firstTag = (editor: LexicalEditor) =>
  editor.getEditorState().read(() => {
    const block = $getRoot().getFirstChild();
    return $isHeadingNode(block) ? block.getTag() : block?.getType();
  });

async function type(editor: LexicalEditor, text: string) {
  for (const letter of text) {
    editor.update(
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText(letter);
      },
      { discrete: true }
    );
    await Promise.resolve();
  }
  await new Promise((resolve) => setTimeout(resolve));
}

async function press(editor: LexicalEditor, digit: number) {
  let stopped = false;
  const event = {
    ctrlKey: true,
    altKey: true,
    metaKey: false,
    shiftKey: false,
    code: `Digit${digit}`,
    preventDefault: () => {
      stopped = true;
    },
  } as KeyboardEvent;
  editor.dispatchCommand(KEY_DOWN_COMMAND, event);
  await new Promise((resolve) => setTimeout(resolve));
  return stopped;
}

describe('heading levels', () => {
  test('only headings depend on the setting', () => {
    expect(offersBlock('h2', [2, 3])).toBe(true);
    expect(offersBlock('h1', [2, 3])).toBe(false);
    expect(offersBlock('paragraph', [])).toBe(true);
    expect(offersBlock('table', [])).toBe(true);
  });

  test('typing # follows the setting, and every level works without it', async () => {
    const limited = setup([2, 3]);
    await type(limited, '# ');
    expect(firstTag(limited)).toBe('paragraph');
    const allowed = setup([2, 3]);
    await type(allowed, '## ');
    expect(firstTag(allowed)).toBe('h2');
    const free = setup();
    await type(free, '###### ');
    expect(firstTag(free)).toBe('h6');
  });

  test('shortcuts reach 5 and 6 once they are offered', async () => {
    const byDefault = setup();
    expect(await press(byDefault, 5)).toBe(false);
    expect(await press(byDefault, 4)).toBe(true);
    expect(firstTag(byDefault)).toBe('h4');
    const all = setup([1, 2, 3, 4, 5, 6]);
    expect(await press(all, 6)).toBe(true);
    expect(firstTag(all)).toBe('h6');
    expect(await press(setup([2, 3]), 1)).toBe(false);
  });

  test('import keeps the levels that menus leave out', () => {
    const editor = setup([2, 3]);
    importMarkdown(editor, '# One\n\n##### Five');
    const tags = editor.getEditorState().read(() =>
      $getRoot()
        .getChildren()
        .map((node) => ($isHeadingNode(node) ? node.getTag() : node.getType()))
    );
    expect(tags).toEqual(['h1', 'h5']);
  });
});
