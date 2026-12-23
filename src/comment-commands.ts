import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';
import { $isInCode } from './code-range.ts';
import { makeCommentThread } from './comment-create.ts';
import { $createCommentMarkNode, $isCommentMarkNode } from './comment-node.tsx';
import { type CommentThread, readCommentThread } from './comment-types.ts';
import { createEntityId } from './entity-id.ts';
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

export function $commentMarks(threadId: string) {
  const marks: Array<import('./comment-node.tsx').CommentMarkNode> = [];
  $walkNodes($getRoot(), (node) => {
    if ($isCommentMarkNode(node) && node.getThread().id === threadId)
      marks.push(node);
  });
  return marks;
}

/** Entries are never removed, so of two copies the longer one is the newer. */
const isNewer = (thread: CommentThread, than: CommentThread) => {
  const size = ({ comments }: CommentThread) =>
    comments.length + comments.filter(({ deleted }) => deleted).length;
  return size(thread) > size(than);
};

/** Threads in document order, one per thread id. Must run inside a read. */
export function $readCommentThreads(): CommentThread[] {
  const threads = new Map<string, CommentThread>();
  $walkNodes($getRoot(), (node) => {
    if (!$isCommentMarkNode(node)) return;
    const thread = readCommentThread(node.getThread());
    if (!thread) return;
    // A pasted copy still has the thread as it was when it was copied.
    const known = threads.get(thread.id);
    if (!known || isNewer(thread, known)) threads.set(thread.id, thread);
  });
  return [...threads.values()];
}

export function getCommentThreads(editor: LexicalEditor): CommentThread[] {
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
      // The colors of code are written anew and would drop the marks.
      const parts = $selectedTextParts(selection).filter(
        (part) => !$isInCode(part)
      );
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

/**
 * Changes a thread on all of its markers; `null` removes them. Returns false
 * when the thread has no marker in the document.
 */
export function updateCommentThread(
  editor: LexicalEditor,
  threadId: string,
  change: (thread: CommentThread) => CommentThread | null,
  tag = 'heroui-editor:comment-update'
): boolean {
  if (!editor.isEditable()) return false;
  let found = false;
  editor.update(
    () => {
      const marks = $commentMarks(threadId);
      if (marks.length === 0) return;
      found = true;
      const thread = marks
        .map((mark) => mark.getThread())
        .reduce((latest, copy) => (isNewer(copy, latest) ? copy : latest));
      const next = change(thread);
      for (const mark of marks) {
        if (!next) $unwrapElement(mark);
        else if (next !== thread) mark.setThread(next);
      }
    },
    { discrete: true, tag }
  );
  return found;
}

export function withReply(
  thread: CommentThread,
  { id, author, content, timestamp }: CommentInput
): CommentThread {
  const entry = {
    id: id ?? createEntityId('reply'),
    author: author?.trim() || 'You',
    content: content.trim(),
    timestamp: timestamp ?? new Date().toISOString(),
  };
  return { ...thread, comments: [...thread.comments, entry] };
}

/** Appends a comment to every marker of the thread. */
export function replyToComment(
  editor: LexicalEditor,
  threadId: string,
  input: CommentInput
): CommentThread | null {
  if (!input.content.trim()) return null;
  let updated: CommentThread | null = null;
  updateCommentThread(
    editor,
    threadId,
    (thread) => {
      updated = withReply(thread, input);
      return updated;
    },
    'heroui-editor:comment-reply'
  );
  return updated;
}

/** The thread with a placeholder for the comment, or null after the last one. */
export function withoutComment(
  thread: CommentThread,
  commentId: string
): CommentThread | null {
  const isShown = (entry: CommentThread['comments'][number]) => !entry.deleted;
  if (!thread.comments.some((e) => isShown(e) && e.id === commentId))
    return thread;
  if (!thread.comments.some((e) => isShown(e) && e.id !== commentId))
    return null;
  return {
    ...thread,
    comments: thread.comments.map((entry) =>
      entry.id === commentId ? { ...entry, content: '', deleted: true } : entry
    ),
  };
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
  let updated: CommentThread | null = null;
  updateCommentThread(
    editor,
    threadId,
    (thread) => {
      const next = withoutComment(thread, commentId);
      updated = next === thread ? null : next;
      return next;
    },
    'heroui-editor:comment-delete'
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
