import {
  $getRoot,
  $getState,
  $setState,
  createState,
  type EditorState,
  HISTORIC_TAG,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
} from 'lexical';
import { BLOCKS_DELETED_TAG } from './block-edit-tags.ts';
import { $commentMarks, $readCommentThreads } from './comment-commands.ts';
import { CommentMarkNode } from './comment-node.tsx';
import { type CommentThread, readCommentThread } from './comment-types.ts';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';

/** Threads whose text was deleted. They are saved with the document. */
const lostThreads = createState('herouiLostComments', {
  parse: (value): readonly CommentThread[] =>
    Array.isArray(value)
      ? value
          .map(readCommentThread)
          .filter((thread): thread is CommentThread => thread !== null)
      : [],
});

export const $readLostThreads = () => $getState($getRoot(), lostThreads);

export const $writeLostThreads = (threads: readonly CommentThread[]) =>
  $setState($getRoot(), lostThreads, threads);

const snapshots = new WeakMap<EditorState, CommentThread[]>();

/** Threads in the text, once per document state. */
export function threadsOf(state: EditorState): CommentThread[] {
  let threads = snapshots.get(state);
  if (!threads) {
    threads = state.read($readCommentThreads);
    snapshots.set(state, threads);
  }
  return threads;
}

/** None of the old blocks is left: the host loaded another document. */
function isOtherDocument(previous: EditorState, next: EditorState) {
  const keys = new Set(next.read(() => $getRoot().getChildrenKeys()));
  return !previous
    .read(() => $getRoot().getChildrenKeys())
    .some((key) => keys.has(key));
}

const importTags = [
  'heroui-editor:import-html',
  'heroui-editor:import-markdown',
];

const ownTags = [
  HISTORIC_TAG,
  'collaboration',
  'heroui-editor:comment-delete',
  'heroui-editor:comment-delete-thread',
  'heroui-editor:comment-lost',
];

function update(editor: LexicalEditor, previous: EditorState) {
  const attached = new Set(
    threadsOf(editor.getEditorState()).map(({ id }) => id)
  );
  const lost = editor.getEditorState().read($readLostThreads);
  const kept = lost.filter(({ id }) => !attached.has(id));
  const removed = threadsOf(previous).filter(
    ({ id }) => !attached.has(id) && !kept.some((thread) => thread.id === id)
  );
  if (removed.length === 0 && kept.length === lost.length) return;
  write(editor, [...kept, ...removed], () => {
    // Text that was pasted back has the thread as it was when it was cut.
    for (const thread of lost)
      for (const mark of $commentMarks(thread.id)) mark.setThread(thread);
  });
}

/** Undo of the deletion also takes this away again. */
function write(
  editor: LexicalEditor,
  threads: readonly CommentThread[],
  $also: () => void = () => {}
) {
  editor.update(
    () => {
      $writeLostThreads(threads);
      $also();
    },
    {
      tag: [
        HISTORY_MERGE_TAG,
        CONTINUED_EDIT_TAG,
        'heroui-editor:comment-lost',
        'skip-dom-selection',
      ],
    }
  );
}

const tracked = new WeakMap<
  LexicalEditor,
  { users: number; stop: () => void }
>();

/**
 * Keeps the thread when somebody deletes the text it is about, and lets go of
 * it when the text comes back, for example by cut and paste.
 */
export function trackLostComments(editor: LexicalEditor): () => void {
  if (!editor.hasNodes([CommentMarkNode])) return () => {};
  const tracker = tracked.get(editor) ?? {
    users: 0,
    stop: editor.registerUpdateListener(
      ({ prevEditorState, editorState, dirtyElements, tags }) => {
        if (dirtyElements.size === 0 || ownTags.some((tag) => tags.has(tag)))
          return;
        const before = threadsOf(prevEditorState).length;
        const lost = editorState.read($readLostThreads).length;
        if (!before && !lost) return;
        if (importTags.some((tag) => tags.has(tag))) {
          // The threads belong to the document that was here before.
          if (lost) write(editor, []);
        } else if (
          tags.has(BLOCKS_DELETED_TAG) ||
          !isOtherDocument(prevEditorState, editorState)
        )
          update(editor, prevEditorState);
      }
    ),
  };
  tracker.users += 1;
  tracked.set(editor, tracker);
  return () => {
    tracker.users -= 1;
    if (tracker.users > 0) return;
    tracker.stop();
    tracked.delete(editor);
  };
}
