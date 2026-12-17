import { expect, test } from 'bun:test';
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
  $setSelection,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import {
  createCommentThread,
  deleteComment,
  deleteCommentThread,
  readCommentThreads,
  replyToComment,
} from '../src/comment-commands.ts';
import { CommentMarkNode } from '../src/comment-node.tsx';
import {
  exportMarkdown,
  exportText,
  importMarkdown,
} from '../src/document-io.ts';
import {
  SuggestionBlockNode,
  SuggestionMarkNode,
} from '../src/suggestion-nodes.tsx';
import { proposeDiff, proposeEdits } from '../src/suggestion-propose.ts';
import {
  acceptAllSuggestions,
  getPendingSuggestions,
} from '../src/suggestion-resolve.ts';

const stamp = '2026-12-16T10:00:00.000Z';

function suggestionEditor(source: string): LexicalEditor {
  const editor = createEditor({
    nodes: [
      SuggestionMarkNode,
      SuggestionBlockNode,
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      LinkNode,
      CommentMarkNode,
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

function commentEditor(source: string): LexicalEditor {
  const editor = createEditor({
    nodes: [CommentMarkNode, LinkNode],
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

function select(editor: LexicalEditor, start: number, end: number) {
  editor.update(
    () => {
      const text = $getRoot().getAllTextNodes()[0];
      const selection = $createRangeSelection();
      selection.anchor.set(text.getKey(), start, 'text');
      selection.focus.set(text.getKey(), end, 'text');
      $setSelection(selection);
    },
    { discrete: true }
  );
  return editor.getEditorState().read(() => $getSelection()?.clone() ?? null);
}

test('importMarkdown is visible to export APIs in the same tick', () => {
  const editor = suggestionEditor('Old');
  importMarkdown(editor, '**hi**');
  expect(exportMarkdown(editor)).toBe('**hi**');
  expect(exportText(editor)).toBe('hi');
});

test('proposeDiff and proposeEdits update pending state and exports same tick', () => {
  const editor = suggestionEditor('The draft is ready.');
  const [summary] = proposeDiff(editor, {
    oldText: 'draft',
    newText: 'final',
    id: 'sync',
  });
  expect(getPendingSuggestions(editor)).toEqual([summary]);
  expect(exportMarkdown(editor)).toBe('The final is ready.');
  expect(exportMarkdown(editor, { pending: 'baseline' })).toBe(
    'The draft is ready.'
  );

  const second = suggestionEditor('Alpha beta');
  const summaries = proposeEdits(
    second,
    [
      { type: 'delete', targetText: 'beta' },
      { type: 'replace', targetText: 'Alpha', text: 'Gamma' },
    ],
    'p'
  );
  expect(summaries.map((item) => item.id)).toEqual(['p-1', 'p-2']);
  expect(
    getPendingSuggestions(second)
      .map((item) => item.id)
      .sort()
  ).toEqual(['p-1', 'p-2']);
  expect(exportMarkdown(second)).toBe('Gamma ');
  expect(exportMarkdown(second, { pending: 'baseline' })).toBe('Alpha beta');
  expect(acceptAllSuggestions(second)).toBe(2);
  expect(getPendingSuggestions(second)).toEqual([]);
  expect(exportMarkdown(second)).toBe('Gamma ');
});

test('comment CRUD returns committed state in the same tick', () => {
  const editor = commentEditor('The quick brown fox jumps');
  const thread = createCommentThread(editor, {
    id: 'thread-a',
    content: 'Tighten this wording',
    author: 'Mina',
    timestamp: stamp,
    selection: select(editor, 4, 9),
  });
  if (!thread) throw new Error('Missing comment thread');
  expect(thread).toMatchObject({ id: 'thread-a', quote: 'quick' });
  expect(readCommentThreads(editor)).toEqual([thread]);

  const reply = replyToComment(editor, 'thread-a', {
    id: 'reply-1',
    content: 'Agreed, use brisk',
    author: 'Leo',
    timestamp: stamp,
  });
  expect(reply?.comments).toHaveLength(2);
  expect(readCommentThreads(editor)[0].comments).toHaveLength(2);

  const deleted = deleteComment(editor, 'thread-a', 'reply-1');
  expect(deleted?.comments[1]).toMatchObject({ deleted: true });
  expect(readCommentThreads(editor)[0].comments[1].deleted).toBe(true);

  expect(deleteCommentThread(editor, 'thread-a')).toBe(true);
  expect(readCommentThreads(editor)).toEqual([]);
});
