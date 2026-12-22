import { Button } from '@heroui/react';
import type { EditorState, LexicalEditor } from 'lexical';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCallback, useId, useState, useSyncExternalStore } from 'react';
import { cn } from './cn.ts';
import {
  $readCommentThreads,
  deleteComment,
  deleteCommentThread,
  replyToComment,
} from './comment-commands.ts';
import { CommentThreadCard } from './comment-thread-card.tsx';
import type { CommentThread } from './comment-types.ts';
import {
  $activeCommentId,
  focusCommentThread,
  getActiveComment,
  setActiveComment,
  subscribeActiveComment,
} from './comment-ui.ts';
import { warnOld } from './deprecation.ts';
import { type EditorMessages, useEditorMessages } from './editor-messages.tsx';
import {
  type EditorInstanceOptions,
  useEditorInstance,
} from './use-editor-instance.ts';

const snapshots = new WeakMap<EditorState, CommentThread[]>();
const emptyThreads: CommentThread[] = [];

function readThreads(editor: LexicalEditor): CommentThread[] {
  const state = editor.getEditorState();
  const cached = snapshots.get(state);
  if (cached) return cached;
  const threads = state.read($readCommentThreads);
  snapshots.set(state, threads);
  return threads;
}

function useCommentThreads(editor: LexicalEditor): CommentThread[] {
  return useSyncExternalStore(
    (onChange) => editor.registerUpdateListener(onChange),
    () => readThreads(editor),
    () => emptyThreads
  );
}

function useActiveCommentId(editor: LexicalEditor): string | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const unregisterEditor = editor.registerUpdateListener(
        ({ editorState }) => {
          setActiveComment(editor, editorState.read($activeCommentId));
          onChange();
        }
      );
      const unregisterStore = subscribeActiveComment(editor, onChange);
      return () => {
        unregisterEditor();
        unregisterStore();
      };
    },
    [editor]
  );
  return useSyncExternalStore(
    subscribe,
    () => getActiveComment(editor),
    () => null
  );
}

function PanelHeader({
  labels,
  collapsed,
  controlsId,
  onToggle,
}: {
  labels: EditorMessages['comments'];
  collapsed: boolean;
  controlsId: string;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold">{labels.panelTitle}</h2>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        className="size-7 min-w-7 rounded-md text-muted"
        aria-label={collapsed ? labels.expand : labels.collapse}
        aria-expanded={!collapsed}
        aria-controls={controlsId}
        onPress={onToggle}
      >
        {collapsed ? (
          <ChevronDown aria-hidden="true" className="size-3.5" />
        ) : (
          <ChevronUp aria-hidden="true" className="size-3.5" />
        )}
      </Button>
    </div>
  );
}

export interface CommentsPanelProps extends EditorInstanceOptions {
  /** Signs new replies. Defaults to `messages.comments.you`. */
  author?: string;
  className?: string;
  /** Wording of this panel. Defaults to the editor's `messages`. */
  messages?: Partial<EditorMessages['comments']>;
  /** @deprecated Use `messages`. */
  labels?: Partial<EditorMessages['comments']>;
}

/** Every comment thread of the document, with replies. */
export function CommentsPanel({
  editor: given,
  author: signature,
  labels: oldMessages,
  messages = oldMessages,
  className,
}: CommentsPanelProps) {
  if (oldMessages) warnOld('CommentsPanel `labels`', '`messages`');
  const editor = useEditorInstance('CommentsPanel', { editor: given });
  const labels = { ...useEditorMessages().comments, ...messages };
  const author = signature ?? labels.you;
  const listId = useId();
  const [collapsed, setCollapsed] = useState(false);
  const threads = useCommentThreads(editor);
  const activeId = useActiveCommentId(editor);
  const active = threads.some((thread) => thread.id === activeId)
    ? activeId
    : null;
  const removeThread = (threadId: string) => {
    deleteCommentThread(editor, threadId);
    if (getActiveComment(editor) === threadId) setActiveComment(editor, null);
  };
  const removeComment = (threadId: string, commentId: string) => {
    const next = deleteComment(editor, threadId, commentId);
    if (!next && getActiveComment(editor) === threadId)
      setActiveComment(editor, null);
  };

  return (
    <aside
      aria-label={labels.panelTitle}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-lg border border-separator bg-surface p-3 text-foreground',
        className
      )}
    >
      <PanelHeader
        labels={labels}
        collapsed={collapsed}
        controlsId={listId}
        onToggle={() => setCollapsed((value) => !value)}
      />
      <div id={listId} hidden={collapsed} className="flex min-w-0 flex-col">
        {threads.length === 0 ? (
          <p className="text-xs text-muted">{labels.empty}</p>
        ) : (
          threads.map((thread) => (
            <CommentThreadCard
              key={thread.id}
              thread={thread}
              active={thread.id === active}
              labels={labels}
              onJump={() => focusCommentThread(editor, thread.id)}
              onReply={(content) =>
                replyToComment(editor, thread.id, { content, author })
              }
              onDeleteComment={(commentId) =>
                removeComment(thread.id, commentId)
              }
              onDeleteThread={() => removeThread(thread.id)}
            />
          ))
        )}
      </div>
    </aside>
  );
}
