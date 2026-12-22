import { LexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor } from 'lexical';
import { useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import { withoutComment, withReply } from './comment-commands.ts';
import { trackLostComments } from './comment-lost.ts';
import {
  type CommentItem,
  changeThread,
  readCommentItems,
} from './comment-threads.ts';
import {
  $activeCommentId,
  focusCommentThread,
  getActiveComment,
  setActiveComment,
  subscribeActiveComment,
} from './comment-ui.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { OverlayContext } from './overlay-scope.tsx';

export interface CommentActions {
  /** Scrolls to the text of a thread, marks it and puts the caret in it. */
  select: (id: string) => void;
  /** Marks a thread without moving the page or the caret. */
  activate: (id: string | null) => void;
  reply: (id: string, content: string) => void;
  resolve: (id: string) => void;
  reopen: (id: string) => void;
  /** Deletes the thread and its mark in the text. */
  remove: (id: string) => void;
  /** Deletes one comment; the last one takes the thread along. */
  removeComment: (id: string, commentId: string) => void;
}

export interface CommentsState extends CommentActions {
  /** In document order, then the threads whose text was deleted. */
  threads: readonly CommentItem[];
  /** Thread at the caret, or the one chosen last. */
  activeId: string | null;
  /** False in a read-only document. */
  canEdit: boolean;
}

const none: CommentItem[] = [];

function subscribeThreads(editor: LexicalEditor, notify: () => void) {
  const stop = trackLostComments(editor);
  const unregister = editor.registerUpdateListener(notify);
  return () => {
    unregister();
    stop();
  };
}

function subscribeActive(editor: LexicalEditor, notify: () => void) {
  let selected = editor.getEditorState().read($activeCommentId);
  const unregister = editor.registerUpdateListener(({ editorState }) => {
    const next = editorState.read($activeCommentId);
    if (next === selected) return;
    selected = next;
    setActiveComment(editor, next);
  });
  const unsubscribe = subscribeActiveComment(editor, notify);
  return () => {
    unregister();
    unsubscribe();
  };
}

function actionsFor(editor: LexicalEditor, author: string): CommentActions {
  const by = author.trim() || 'You';
  return {
    select: (id) => {
      if (!focusCommentThread(editor, id)) setActiveComment(editor, id);
    },
    activate: (id) => setActiveComment(editor, id),
    reply: (id, content) => {
      if (content.trim())
        changeThread(editor, id, (thread) =>
          withReply(thread, { content, author })
        );
    },
    resolve: (id) => {
      const resolved = { author: by, timestamp: new Date().toISOString() };
      changeThread(editor, id, (thread) => ({ ...thread, resolved }));
    },
    reopen: (id) =>
      changeThread(editor, id, ({ resolved: _, ...thread }) => thread),
    remove: (id) => changeThread(editor, id, () => null),
    removeComment: (id, commentId) =>
      changeThread(editor, id, (thread) => withoutComment(thread, commentId)),
  };
}

function useEditable(editor: LexicalEditor) {
  return useSyncExternalStore(
    useCallback((notify) => editor.registerEditableListener(notify), [editor]),
    () => editor.isEditable(),
    () => false
  );
}

/**
 * Comment threads and what one can do with them. Inside `Editor` it needs no
 * instance; anywhere else pass the one from `onEditorReady`. New replies are
 * signed with `author`, or with the editor's `commentAuthor`.
 */
export function useComments(options?: {
  editor?: LexicalEditor;
  author?: string;
}): CommentsState {
  const context = useContext(LexicalComposerContext);
  const scope = useContext(OverlayContext);
  const { comments } = useEditorMessages();
  const editor = options?.editor ?? context?.[0];
  if (!editor)
    throw new Error('useComments needs an editor or a place inside Editor.');
  const author = options?.author ?? scope.commentAuthor ?? comments.you;
  const threads = useSyncExternalStore(
    useCallback((notify) => subscribeThreads(editor, notify), [editor]),
    () => readCommentItems(editor),
    () => none
  );
  const activeId = useSyncExternalStore(
    useCallback((notify) => subscribeActive(editor, notify), [editor]),
    () => getActiveComment(editor),
    () => null
  );
  const canEdit = useEditable(editor);
  const actions = useMemo(() => actionsFor(editor, author), [editor, author]);
  return {
    ...actions,
    threads,
    activeId: threads.some(({ id }) => id === activeId) ? activeId : null,
    canEdit,
  };
}
