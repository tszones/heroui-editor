import type { LexicalEditor } from 'lexical';
import { updateCommentThread } from './comment-commands.ts';
import {
  $readLostThreads,
  $writeLostThreads,
  threadsOf,
} from './comment-lost.ts';
import type { CommentThread } from './comment-types.ts';

/** A thread as a panel shows it. */
export interface CommentItem extends CommentThread {
  isResolved: boolean;
  /** Its text was deleted; `quote` still says what it was about. */
  isLost: boolean;
}

const cache = new WeakMap<object, CommentItem[]>();

/** Threads in document order, then the ones that lost their text. */
export function readCommentItems(editor: LexicalEditor): CommentItem[] {
  const state = editor.getEditorState();
  const cached = cache.get(state);
  if (cached) return cached;
  const attached = threadsOf(state);
  const ids = new Set(attached.map(({ id }) => id));
  const lost = state.read($readLostThreads).filter(({ id }) => !ids.has(id));
  const item = (isLost: boolean) => (thread: CommentThread) => ({
    ...thread,
    isResolved: Boolean(thread.resolved),
    isLost,
  });
  const items = [...attached.map(item(false)), ...lost.map(item(true))];
  cache.set(state, items);
  return items;
}

/** Changes a thread wherever it is kept. */
export function changeThread(
  editor: LexicalEditor,
  id: string,
  change: (thread: CommentThread) => CommentThread | null
) {
  if (!editor.isEditable()) return;
  if (updateCommentThread(editor, id, change, 'heroui-editor:comment-delete'))
    return;
  editor.update(
    () => {
      const lost = $readLostThreads();
      $writeLostThreads(
        lost.flatMap((thread) =>
          thread.id === id ? (change(thread) ?? []) : thread
        )
      );
    },
    { discrete: true, tag: 'heroui-editor:comment-lost' }
  );
}
