import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';
import { $createCommentMarkNode, $isCommentMarkNode } from './comment-node.tsx';
import {
  type CommentThread,
  createEntityId,
  makeCommentThread,
  readCommentThread,
} from './comment-types.ts';
import {
  $restoreRangeSelection,
  $selectedTextParts,
  $unwrapElement,
  $walkNodes,
  $wrapTextParts,
} from './selection-text.ts';

export interface CommentInput {
  content: string;
  author?: string;
  timestamp?: string;
  id?: string;
}

export interface CreateCommentInput extends CommentInput {
  selection?: BaseSelection | null;
}

function $commentMarks(threadId: string) {
  const marks: Array<import('./comment-node.tsx').CommentMarkNode> = [];
  $walkNodes($getRoot(), (node) => {
    if ($isCommentMarkNode(node) && node.getThread().id === threadId)
      marks.push(node);
  });
  return marks;
}

/** Threads in document order, one per thread id. Must run inside a read. */
export function $readCommentThreads(): CommentThread[] {
  const seen = new Set<string>();
  const threads: CommentThread[] = [];
  $walkNodes($getRoot(), (node) => {
    if (!$isCommentMarkNode(node)) return;
    const thread = readCommentThread(node.getThread());
    if (!thread || seen.has(thread.id)) return;
    seen.add(thread.id);
    threads.push(thread);
  });
  return threads;
}

export function readCommentThreads(editor: LexicalEditor): CommentThread[] {
  return editor.getEditorState().read($readCommentThreads);
}

/** Wraps the selected text in comment markers and returns the new thread. */
export function createCommentThread(
  editor: LexicalEditor,
  input: CreateCommentInput
): CommentThread | null {
  if (!editor.isEditable()) return null;
  const content = input.content.trim();
  if (!content) return null;
  let created: CommentThread | null = null;
  editor.update(
    () => {
      const saved = input.selection
        ? $restoreRangeSelection(input.selection)
        : null;
      if (input.selection) {
        if (!saved) return;
        $setSelection(saved.clone());
      }
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || selection.isCollapsed()) return;
      const quote = selection.getTextContent().trim();
      if (!quote) return;
      const parts = $selectedTextParts(selection);
      if (parts.length === 0) return;
      const thread = makeCommentThread({
        id: input.id,
        content,
        quote,
        author: input.author,
        timestamp: input.timestamp,
      });
      const marks = $wrapTextParts(parts, () => $createCommentMarkNode(thread));
      marks.at(-1)?.selectEnd();
      created = thread;
    },
    { discrete: true, tag: 'heroui-editor:comment-create' }
  );
  return created;
}

/** Appends a comment to every marker of the thread. */
export function replyToComment(
  editor: LexicalEditor,
  threadId: string,
  input: CommentInput
): CommentThread | null {
  if (!editor.isEditable()) return null;
  const content = input.content.trim();
  if (!content) return null;
  let updated: CommentThread | null = null;
  editor.update(
    () => {
      const marks = $commentMarks(threadId);
      if (marks.length === 0) return;
      const thread = marks[0].getThread();
      const next: CommentThread = {
        ...thread,
        comments: [
          ...thread.comments,
          {
            id: input.id ?? createEntityId('reply'),
            author: input.author?.trim() || 'You',
            content,
            timestamp: input.timestamp ?? new Date().toISOString(),
          },
        ],
      };
      for (const mark of marks) mark.setThread(next);
      updated = next;
    },
    { discrete: true, tag: 'heroui-editor:comment-reply' }
  );
  return updated;
}

/**
 * Deleting one comment keeps a deleted placeholder while other comments remain.
 * Deleting the last visible comment removes the thread and its anchor marks.
 */
export function deleteComment(
  editor: LexicalEditor,
  threadId: string,
  commentId: string
): CommentThread | null {
  if (!editor.isEditable()) return null;
  let updated: CommentThread | null = null;
  editor.update(
    () => {
      const marks = $commentMarks(threadId);
      if (marks.length === 0) return;
      const thread = marks[0].getThread();
      if (
        !thread.comments.some(
          (entry) => !entry.deleted && entry.id === commentId
        )
      )
        return;
      const visible = thread.comments.filter(
        (entry) => !entry.deleted && entry.id !== commentId
      );
      if (visible.length === 0) {
        for (const mark of marks) $unwrapElement(mark);
        return;
      }
      const next: CommentThread = {
        ...thread,
        comments: thread.comments.map((entry) =>
          entry.id === commentId
            ? { ...entry, content: '', deleted: true }
            : entry
        ),
      };
      for (const mark of marks) mark.setThread(next);
      updated = next;
    },
    { discrete: true, tag: 'heroui-editor:comment-delete' }
  );
  return updated;
}

/** Removes the whole thread and unwraps every anchor mark. */
export function deleteCommentThread(
  editor: LexicalEditor,
  threadId: string
): boolean {
  if (!editor.isEditable()) return false;
  let removed = false;
  editor.update(
    () => {
      const marks = $commentMarks(threadId);
      if (marks.length === 0) return;
      for (const mark of marks) $unwrapElement(mark);
      removed = true;
    },
    { discrete: true, tag: 'heroui-editor:comment-delete-thread' }
  );
  return removed;
}
