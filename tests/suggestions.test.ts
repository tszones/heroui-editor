import { describe, expect, test } from 'bun:test';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { LinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $createListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import {
  $createHeadingNode,
  $createQuoteNode,
  HeadingNode,
  QuoteNode,
} from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createRangeSelection,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  createEditor,
  type LexicalEditor,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { exportMarkdown, exportText } from '../src/document-io.ts';
import { projectExportJson } from '../src/export-projection.ts';
import {
  $createSuggestionBlockNode,
  SuggestionBlockNode,
  SuggestionMarkNode,
} from '../src/suggestion-nodes.tsx';
import {
  proposeEdits,
  proposeSelectionEdit,
} from '../src/suggestion-propose.ts';
import {
  acceptAllSuggestions,
  acceptSuggestion,
  getPendingSuggestions,
  rejectAllSuggestions,
  rejectSuggestion,
} from '../src/suggestion-resolve.ts';

function setup(source = 'The draft is ready.') {
  const editor = createEditor({
    nodes: [
      SuggestionMarkNode,
      SuggestionBlockNode,
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      LinkNode,
    ],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append($createParagraphNode().append($createTextNode(source)));
    },
    { discrete: true }
  );
  return editor;
}

function setBody(editor: LexicalEditor, build: () => void) {
  editor.update(
    () => {
      $getRoot().clear();
      build();
    },
    { discrete: true }
  );
}

test('proposes replace, preserves pending markers in JSON and projects final export', () => {
  const editor = setup();
  const [summary] = proposeEdits(editor, [
    { type: 'replace', id: 'text-1', targetText: 'draft', text: 'final copy' },
  ]);
  expect(summary).toMatchObject({
    id: 'text-1',
    change: 'replace',
    scope: 'text',
    status: 'pending',
    oldText: 'draft',
    newText: 'final copy',
  });
  expect(getPendingSuggestions(editor)).toEqual([summary]);
  const json = editor.getEditorState().toJSON();
  expect(JSON.stringify(json)).toContain('heroui-suggestion-mark');

  const restored = setup('unused');
  restored.setEditorState(restored.parseEditorState(JSON.stringify(json)));
  expect(getPendingSuggestions(restored)).toEqual([summary]);
  expect(exportMarkdown(restored)).toBe('The final copy is ready.');
  expect(exportText(restored)).toBe('The final copy is ready.');
  expect(exportMarkdown(restored, { pending: 'baseline' })).toBe(
    'The draft is ready.'
  );
});

test('accept and reject resolve delete, insert and replace markers', async () => {
  const editor = setup('Alpha beta gamma');
  proposeEdits(
    editor,
    [
      { type: 'delete', targetText: 'beta' },
      { type: 'insert', afterText: 'gamma', text: ' delta' },
    ],
    { idPrefix: 'mix' }
  );
  expect(getPendingSuggestions(editor).map((item) => item.id)).toEqual([
    'mix-1',
    'mix-2',
  ]);
  expect(exportMarkdown(editor)).toBe('Alpha  gamma delta');
  expect(exportMarkdown(editor, { pending: 'baseline' })).toBe(
    'Alpha beta gamma'
  );
  expect(acceptSuggestion(editor, 'mix-1')).toBe(true);
  expect(rejectSuggestion(editor, 'mix-2')).toBe(true);
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(exportMarkdown(editor)).toBe('Alpha  gamma');
});

test('rejecting a replace restores old text and drops new text', async () => {
  const editor = setup('The draft is ready.');
  proposeEdits(editor, [
    { type: 'replace', id: 'r1', targetText: 'draft', text: 'final' },
  ]);
  expect(rejectSuggestion(editor, 'r1')).toBe(true);
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(exportMarkdown(editor)).toBe('The draft is ready.');
});

test('replaces a paragraph with a heading, inserts a list item and accepts all', async () => {
  const editor = setup('Publish on Friday.');
  proposeEdits(
    editor,
    [
      {
        type: 'replaceBlock',
        targetText: 'Publish on Friday.',
        text: 'Launch checklist',
        blockType: 'h2',
      },
      {
        type: 'insertBlock',
        afterText: 'Publish on Friday.',
        text: 'Announce the release',
        blockType: 'bullet',
      },
    ],
    { idPrefix: 'block' }
  );
  expect(getPendingSuggestions(editor).map((item) => item.blockType)).toEqual([
    'h2',
    'bullet',
  ]);
  expect(exportMarkdown(editor)).toBe(
    '## Launch checklist\n\n- Announce the release'
  );
  expect(exportMarkdown(editor, { pending: 'baseline' })).toBe(
    'Publish on Friday.'
  );
  expect(acceptAllSuggestions(editor)).toBe(2);
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(exportMarkdown(editor)).toBe(
    '## Launch checklist\n\n- Announce the release'
  );
  expect(
    projectExportJson(editor.getEditorState().toJSON(), 'final').changed
  ).toBe(false);
});

test('rejects block changes and restores the original paragraph and list', async () => {
  const editor = setup('unused');
  setBody(editor, () => {
    const list = $createListNode('bullet');
    const item = $createListItemNode();
    item.append($createTextNode('Keep me'));
    list.append(item);
    $getRoot().append(
      $createParagraphNode().append($createTextNode('Heading candidate')),
      list
    );
  });
  proposeEdits(
    editor,
    [
      {
        type: 'replaceBlock',
        targetText: 'Heading candidate',
        text: 'Title',
        blockType: 'h1',
      },
      { type: 'deleteBlock', targetText: 'Keep me' },
    ],
    { idPrefix: 'reject' }
  );
  expect(rejectAllSuggestions(editor)).toBe(2);
  expect(exportMarkdown(editor)).toBe('Heading candidate\n\n- Keep me');
});

test('supports quote replacement and typed block JSON projection', async () => {
  const editor = setup('Quote source');
  setBody(editor, () => {
    $getRoot().append(
      $createParagraphNode().append($createTextNode('Paragraph body')),
      $createQuoteNode().append($createTextNode('Old quote'))
    );
  });
  proposeEdits(
    editor,
    [
      {
        type: 'replaceBlock',
        targetText: 'Paragraph body',
        text: 'Quoted line',
        blockType: 'quote',
      },
      { type: 'deleteBlock', targetText: 'Old quote' },
    ],
    { idPrefix: 'types' }
  );
  const projected = projectExportJson(
    editor.getEditorState().toJSON(),
    'final'
  );
  expect(projected.changed).toBe(true);
  expect(JSON.stringify(projected.json)).toContain('"type":"quote"');
  expect(JSON.stringify(projected.json)).not.toContain('Old quote');
  expect(exportMarkdown(editor)).toBe('> Quoted line');
});

test('rejects overlapping proposals without losing original text and keeps adjacent ones', async () => {
  const editor = setup('Alpha beta gamma');
  proposeEdits(editor, [
    { type: 'replace', id: 'first', targetText: 'Alpha beta', text: 'One' },
  ]);
  expect(
    proposeEdits(editor, [{ type: 'replace', targetText: 'beta', text: 'Two' }])
  ).toEqual([]);
  expect(exportMarkdown(editor, { pending: 'baseline' })).toBe(
    'Alpha beta gamma'
  );
  expect(
    proposeEdits(editor, [
      { type: 'replace', id: 'second', targetText: 'gamma', text: 'Three' },
    ]).length
  ).toBe(1);
  expect(getPendingSuggestions(editor).map((item) => item.id)).toEqual([
    'first',
    'second',
  ]);
  expect(exportMarkdown(editor)).toBe('One Three');
  expect(exportMarkdown(editor, { pending: 'baseline' })).toBe(
    'Alpha beta gamma'
  );
});

test('editing pending text merges into the accepted or rejected side', async () => {
  const editor = setup('The draft is ready.');
  proposeEdits(editor, [
    { type: 'replace', id: 'edit', targetText: 'draft', text: 'final' },
  ]);
  editor.update(
    () => {
      const nodes = $getRoot().getAllTextNodes();
      const inserted = nodes.find((node) => node.getTextContent() === 'final');
      inserted?.setTextContent('published');
    },
    { discrete: true }
  );
  expect(acceptSuggestion(editor, 'edit')).toBe(true);
  expect(exportMarkdown(editor)).toBe('The published is ready.');
});

test('undo and redo restore pending suggestions and resolution results', async () => {
  const editor = setup('The draft is ready.');
  const history = createEmptyHistoryState();
  registerHistory(editor, history, 0, () => 1000);
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append(
          $createParagraphNode().append($createTextNode('The draft is ready.'))
        );
    },
    { discrete: true }
  );
  proposeEdits(editor, [
    { type: 'replace', id: 'history', targetText: 'draft', text: 'final' },
  ]);
  expect(acceptSuggestion(editor, 'history')).toBe(true);
  expect(exportMarkdown(editor)).toBe('The final is ready.');
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  await Promise.resolve();
  expect(getPendingSuggestions(editor)).toHaveLength(1);
  expect(exportMarkdown(editor)).toBe('The final is ready.');
  editor.dispatchCommand(REDO_COMMAND, undefined);
  await Promise.resolve();
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(exportMarkdown(editor)).toBe('The final is ready.');
});

test('ignores read-only editors, missing targets and empty edits', async () => {
  const editor = setup('Only text');
  expect(
    proposeEdits(editor, [{ type: 'replace', targetText: '', text: 'x' }])
  ).toEqual([]);
  expect(
    proposeEdits(editor, [
      { type: 'replace', targetText: 'missing', text: 'x' },
    ])
  ).toEqual([]);
  expect(proposeEdits(editor, [])).toEqual([]);
  expect(acceptSuggestion(editor, 'missing')).toBe(false);
  expect(rejectSuggestion(editor, 'missing')).toBe(false);
  editor.setEditable(false);
  expect(
    proposeEdits(editor, [
      { type: 'replace', targetText: 'Only', text: 'Just' },
    ])
  ).toEqual([]);
  expect(acceptAllSuggestions(editor)).toBe(0);
});

test('selection and copy text stay safe across pending markers', async () => {
  const editor = setup('The draft is ready.');
  proposeEdits(editor, [
    { type: 'replace', id: 'copy', targetText: 'draft', text: 'final' },
  ]);
  editor.update(
    () => {
      const nodes = $getRoot().getAllTextNodes();
      const last = nodes.at(-1);
      const first = nodes[0];
      if (last && $isTextNode(last) && $isTextNode(first)) {
        const selection = $createRangeSelection();
        selection.anchor.set(first.getKey(), 0, 'text');
        selection.focus.set(last.getKey(), last.getTextContentSize(), 'text');
        $setSelection(selection);
      }
    },
    { discrete: true }
  );
  const selected = editor.getEditorState().read(() => {
    const selection = $getSelection();
    return $isRangeSelection(selection) ? selection.getTextContent() : '';
  });
  expect(selected.length).toBeGreaterThan(0);
  expect(selected).not.toContain('heroui');
  expect(exportText(editor)).toBe('The final is ready.');
});

test('writing goes on right after a proposal for the selected words', () => {
  for (const words of ['draft', 'ready.']) {
    const editor = setup('The draft is ready.');
    editor.update(
      () => {
        const line = $getRoot().getAllTextNodes()[0];
        const at = line.getTextContent().indexOf(words);
        line.select(at, at + words.length);
      },
      { discrete: true }
    );
    expect(proposeSelectionEdit(editor, 'done')?.oldText).toBe(words);
    editor.update(
      () => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) throw new Error('no caret');
        expect(selection.isCollapsed()).toBe(true);
        selection.insertText('!');
      },
      { discrete: true }
    );
    const both =
      words === 'draft' ? 'The done! is ready.' : 'The draft is done!';
    expect(exportText(editor)).toBe(both);
    rejectAllSuggestions(editor);
    expect(exportText(editor)).toBe(both.replace('done', words));
  }
});
