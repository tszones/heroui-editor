import { describe, expect, test } from 'bun:test';
import { LinkNode } from '@lexical/link';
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
  getCommentThreads,
  replyToComment,
} from '../src/comment-commands.ts';
import { trackLostComments } from '../src/comment-lost.ts';
import { CommentMarkNode } from '../src/comment-node.tsx';
import { exportMarkdown, exportText } from '../src/document-io.ts';
import { registerDocumentChanges } from '../src/editor-changes.ts';
import { projectExportJson } from '../src/export-projection.ts';

const stamp = '2026-12-16T10:00:00.000Z';

function setup(text = 'The quick brown fox jumps') {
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
        .append($createParagraphNode().append($createTextNode(text)));
    },
    { discrete: true }
  );
  return editor;
}

function select(editor: LexicalEditor, start: number, end: number) {
  editor.update(
    () => {
      const nodes = $getRoot().getAllTextNodes();
      let offset = 0;
      const selection = $createRangeSelection();
      let startNode = nodes[0];
      let endNode = nodes[0];
      let startOffset = 0;
      let endOffset = 0;
      for (const node of nodes) {
        const size = node.getTextContentSize();
        if (start >= offset && start <= offset + size) {
          startNode = node;
          startOffset = start - offset;
        }
        if (end >= offset && end <= offset + size) {
          endNode = node;
          endOffset = end - offset;
        }
        offset += size;
      }
      selection.anchor.set(startNode.getKey(), startOffset, 'text');
      selection.focus.set(endNode.getKey(), endOffset, 'text');
      $setSelection(selection);
    },
    { discrete: true }
  );
  return editor.getEditorState().read(() => $getSelection()?.clone() ?? null);
}

describe('comment threads', () => {
  test('creates markers, replies and serializes thread data in Lexical JSON', async () => {
    const editor = setup();
    const first = createCommentThread(editor, {
      id: 'thread-a',
      content: 'Tighten this wording',
      author: 'Mina',
      timestamp: stamp,
      selection: select(editor, 4, 9),
    });
    if (!first) throw new Error('Missing comment thread');
    expect(first).toMatchObject({ id: 'thread-a', quote: 'quick' });
    expect(getCommentThreads(editor)).toEqual([first]);

    replyToComment(editor, 'thread-a', {
      id: 'reply-1',
      content: 'Agreed, use brisk',
      author: 'Leo',
      timestamp: stamp,
    });
    const threads = getCommentThreads(editor);
    expect(threads[0].comments).toHaveLength(2);
    expect(threads[0].comments[1]).toMatchObject({
      id: 'reply-1',
      author: 'Leo',
      content: 'Agreed, use brisk',
    });

    const json = editor.getEditorState().toJSON();
    const restored = createEditor({
      nodes: [CommentMarkNode, LinkNode],
      onError(error) {
        throw error;
      },
    });
    restored.setEditorState(restored.parseEditorState(JSON.stringify(json)));
    expect(getCommentThreads(restored)).toEqual(threads);
    expect(JSON.stringify(json)).toContain('heroui-comment-mark');
    expect(JSON.stringify(json)).toContain('Agreed, use brisk');
  });
});

describe('comment anchors and export', () => {
  test('keeps overlapping anchors independent and exports plain text', async () => {
    const editor = setup();
    createCommentThread(editor, {
      id: 'one',
      content: 'First',
      timestamp: stamp,
      selection: select(editor, 4, 14),
    });
    createCommentThread(editor, {
      id: 'two',
      content: 'Second',
      timestamp: stamp,
      selection: select(editor, 10, 19),
    });
    expect(getCommentThreads(editor).map((thread) => thread.id)).toEqual([
      'one',
      'two',
    ]);
    expect(exportMarkdown(editor)).toBe('The quick brown fox jumps');
    expect(exportText(editor)).toBe('The quick brown fox jumps');
    expect(exportMarkdown(editor)).not.toContain('First');
    const projected = projectExportJson(
      editor.getEditorState().toJSON(),
      'final'
    );
    expect(projected.changed).toBe(true);
    expect(JSON.stringify(projected.json)).not.toContain('heroui-comment-mark');
    expect(JSON.stringify(projected.json)).not.toContain('Second');

    deleteCommentThread(editor, 'one');
    expect(getCommentThreads(editor).map((thread) => thread.id)).toEqual([
      'two',
    ]);
    expect(exportMarkdown(editor)).toBe('The quick brown fox jumps');
    deleteCommentThread(editor, 'two');
    expect(getCommentThreads(editor)).toEqual([]);
    expect(exportMarkdown(editor)).toBe('The quick brown fox jumps');
  });
});

describe('comment deletion boundaries', () => {
  test('keeps a deleted placeholder until the last visible comment is removed', async () => {
    const editor = setup('Short note');
    createCommentThread(editor, {
      id: 'thread-b',
      content: 'Open question',
      timestamp: stamp,
      selection: select(editor, 0, 5),
    });
    replyToComment(editor, 'thread-b', {
      id: 'reply-b',
      content: 'Answered',
      timestamp: stamp,
    });
    const withPlaceholder = deleteComment(editor, 'thread-b', 'reply-b');
    expect(withPlaceholder?.comments).toHaveLength(2);
    expect(withPlaceholder?.comments[0]).toMatchObject({
      content: 'Open question',
    });
    expect(withPlaceholder?.comments[0].deleted).toBeUndefined();
    expect(withPlaceholder?.comments[1]).toMatchObject({
      id: 'reply-b',
      content: '',
      deleted: true,
    });
    expect(getCommentThreads(editor)).toHaveLength(1);

    expect(deleteComment(editor, 'thread-b', 'reply-b')).toBeNull();
    const remaining = getCommentThreads(editor)[0].comments[0].id;
    expect(deleteComment(editor, 'thread-b', remaining)).toBeNull();
    expect(getCommentThreads(editor)).toEqual([]);
    expect(exportMarkdown(editor)).toBe('Short note');
  });

  test('ignores empty and read-only requests safely', async () => {
    const editor = setup();
    expect(
      createCommentThread(editor, {
        content: '   ',
        selection: select(editor, 0, 3),
      })
    ).toBeNull();
    expect(replyToComment(editor, 'missing', { content: 'Hello' })).toBeNull();
    expect(deleteCommentThread(editor, 'missing')).toBe(false);
    editor.setEditable(false);
    expect(
      createCommentThread(editor, {
        content: 'Read only',
        selection: select(editor, 0, 3),
      })
    ).toBeNull();
  });
});

test('the host hears of a thread that is kept after its text was deleted', async () => {
  const editor = setup();
  createCommentThread(editor, {
    id: 'kept',
    content: 'Why quick?',
    timestamp: stamp,
    selection: select(editor, 4, 9),
  });
  const stop = trackLostComments(editor);
  let told = '';
  registerDocumentChanges(editor, () => (state) => {
    told = JSON.stringify(state);
  });
  select(editor, 4, 9);
  editor.update(() => $getSelection()?.insertText(''), { discrete: true });
  await Bun.sleep(5);
  expect(JSON.stringify(editor.getEditorState())).toContain('Why quick?');
  expect(told).toContain('Why quick?');
  stop();
});
