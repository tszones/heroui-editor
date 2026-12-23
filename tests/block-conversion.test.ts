import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { TableCellNode, TableNode, TableRowNode } from '@lexical/table';
import {
  $createRangeSelection,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  createEditor,
  type LexicalEditor,
  UNDO_COMMAND,
} from 'lexical';
import { setBlockType } from '../src/block-type-command.ts';
import { exportMarkdown, importMarkdown } from '../src/index.ts';
import { readOutline } from '../src/outline.ts';
import { readSelectionState } from '../src/use-selection-state.ts';

function editorWith(markdown: string) {
  const editor = createEditor({
    nodes: [
      HeadingNode,
      QuoteNode,
      CodeNode,
      ListNode,
      ListItemNode,
      LinkNode,
      TableNode,
      TableRowNode,
      TableCellNode,
      HorizontalRuleNode,
    ],
    onError(error) {
      throw error;
    },
  });
  importMarkdown(editor, markdown);
  editor.update(() => undefined, { discrete: true });
  registerHistory(editor, createEmptyHistoryState(), 300);
  return editor;
}

/** Selects from `from` in the first text to `to` characters into the last. */
function select(editor: LexicalEditor, from: number, to: number, back = false) {
  editor.update(
    () => {
      const texts = $getRoot().getAllTextNodes();
      const selection = $createRangeSelection();
      const start = [texts[0].getKey(), from, 'text'] as const;
      const end = [texts[texts.length - 1].getKey(), to, 'text'] as const;
      selection.anchor.set(...(back ? end : start));
      selection.focus.set(...(back ? start : end));
      $setSelection(selection);
    },
    { discrete: true }
  );
}

function convert(editor: LexicalEditor, type: string) {
  setBlockType(editor, type);
  editor.update(() => undefined, { discrete: true });
}

const read = (editor: LexicalEditor) =>
  editor.getEditorState().read(readSelectionState);
const markdown = (editor: LexicalEditor) => exportMarkdown(editor).trim();
const selected = (editor: LexicalEditor) =>
  editor.getEditorState().read(() => {
    const selection = $getSelection();
    return $isRangeSelection(selection) ? selection.getTextContent() : null;
  });

describe('headings 4 to 6', () => {
  test('Markdown headings are recognised at every level', () => {
    for (const level of [4, 5, 6]) {
      const editor = editorWith(`${'#'.repeat(level)} Deep`);
      select(editor, 0, 4);
      expect(read(editor).block).toBe(`h${level}`);
      expect(markdown(editor)).toBe(`${'#'.repeat(level)} Deep`);
      expect(readOutline(editor)[0]).toMatchObject({ level, text: 'Deep' });
    }
  });
});

describe('converting a selection', () => {
  const types = ['h1', 'h4', 'bullet', 'number', 'check', 'quote', 'paragraph'];

  for (const type of types)
    test(`every selected block becomes ${type} and keeps the selection`, () => {
      const editor = editorWith('Alpha **bold** one\n\n## Beta\n\n> Gamma');
      select(editor, 2, 3);
      const before = selected(editor)?.replace(/\n+/g, '\n');
      expect(read(editor).blockMixed).toBe(true);
      convert(editor, type);
      expect(read(editor)).toMatchObject({ block: type, blockMixed: false });
      expect(selected(editor)?.replace(/\n+/g, '\n')).toBe(before);
      expect(markdown(editor)).toContain('**bold**');
    });

  test('a backward selection reports the first block and converts all', () => {
    const editor = editorWith('# One\n\nTwo');
    select(editor, 0, 3, true);
    expect(read(editor)).toMatchObject({ block: 'h1', blockMixed: true });
    convert(editor, 'h3');
    expect(markdown(editor)).toBe('### One\n\n### Two');
  });

  test('a range ending before the next block leaves that block alone', () => {
    const editor = editorWith('One\n\n# Two');
    select(editor, 0, 0);
    expect(read(editor).blockMixed).toBe(false);
    convert(editor, 'h2');
    expect(markdown(editor)).toBe('## One\n\n# Two');
  });

  test('list items turn into headings and back', () => {
    const editor = editorWith('- One\n- Two\n- Three');
    select(editor, 0, 5);
    convert(editor, 'h4');
    expect(markdown(editor)).toBe('#### One\n\n#### Two\n\n#### Three');
    convert(editor, 'check');
    expect(markdown(editor)).toBe('- [ ] One\n- [ ] Two\n- [ ] Three');
  });

  test('several blocks become one code block', () => {
    const editor = editorWith('# One\n\nTwo\n\n- Three');
    select(editor, 0, 5);
    convert(editor, 'code');
    expect(markdown(editor)).toBe('```\nOne\nTwo\nThree\n```');
    expect(read(editor)).toMatchObject({ kind: 'code', block: 'code' });
  });
});

test('five conversions undo one at a time', () => {
  const editor = editorWith('Alpha **bold**');
  select(editor, 0, 4);
  const steps = [markdown(editor)];
  for (const type of ['h1', 'h4', 'bullet', 'quote', 'h2']) {
    convert(editor, type);
    steps.push(markdown(editor));
  }
  expect(new Set(steps).size).toBe(6);
  for (const expected of steps.slice(0, -1).reverse()) {
    editor.dispatchCommand(UNDO_COMMAND, undefined);
    editor.update(() => undefined, { discrete: true });
    expect(markdown(editor)).toBe(expected);
  }
});
