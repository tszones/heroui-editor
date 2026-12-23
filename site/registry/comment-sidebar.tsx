'use client';

import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import {
  type CommentItem,
  CommentReply,
  type CommentsState,
  CommentTime,
  EditorPanel,
  useComments,
  useEditorMessages,
  useMessageFormat,
} from 'heroui-editor';
import { CornerDownRight, Unlink } from 'lucide-react';
import { useState } from 'react';

const filters = {
  open: ({ isResolved }: CommentItem) => !isResolved,
  resolved: ({ isResolved }: CommentItem) => isResolved,
  all: () => true,
};
type Filter = keyof typeof filters;

interface ThreadProps {
  thread: CommentItem;
  comments: CommentsState;
}

function Actions({ thread, comments }: ThreadProps) {
  const { comments: labels } = useEditorMessages();
  const { remove, reopen, resolve } = comments;
  return (
    <div className="mt-2 flex gap-1.5">
      <Button
        size="sm"
        variant="tertiary"
        className="h-7 rounded-full px-3 text-xs"
        onPress={() =>
          thread.isResolved ? reopen(thread.id) : resolve(thread.id)
        }
      >
        {thread.isResolved ? labels.reopen : labels.resolve}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="h-7 rounded-full px-3 text-xs"
        onPress={() => remove(thread.id)}
      >
        {labels.delete}
      </Button>
    </div>
  );
}

function Thread({ thread, comments }: ThreadProps) {
  const { comments: labels } = useEditorMessages();
  const format = useMessageFormat();
  const { activeId, canEdit, reply, select } = comments;
  const isActive = thread.id === activeId;
  const [first, ...replies] = thread.comments.filter(({ deleted }) => !deleted);
  return (
    <li className="border-b border-separator px-4 py-3 last:border-b-0">
      <button
        type="button"
        aria-current={isActive ? 'true' : undefined}
        className="block w-full cursor-pointer rounded-md text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-focus"
        onClick={() => select(thread.id)}
      >
        <span className="sr-only">
          {format(labels.goToComment, { quote: thread.quote })}
        </span>
        <span
          aria-hidden="true"
          className={`line-clamp-1 border-s-2 ps-2 ${isActive ? 'border-foreground' : 'border-separator'} ${thread.isLost ? 'text-muted line-through' : 'text-muted'}`}
        >
          {thread.quote}
        </span>
        {thread.isLost ? (
          <span className="mt-1.5 flex items-center gap-1.5 text-xs text-warning-soft-foreground">
            <Unlink aria-hidden="true" className="size-3.5" />
            {labels.lost}
          </span>
        ) : null}
        <span className="mt-1.5 flex items-baseline justify-between gap-2">
          <span className="truncate font-medium">{first.author}</span>
          <CommentTime
            timestamp={first.timestamp}
            className="shrink-0 text-xs text-muted"
          />
        </span>
        <span dir="auto" className="block wrap-anywhere">
          {first.content}
        </span>
      </button>
      {replies.map(({ id, author, content }) => (
        <p key={id} className="mt-1.5 flex gap-1.5 text-sm">
          <CornerDownRight
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0 text-muted rtl:-scale-x-100"
          />
          <span className="min-w-0 wrap-anywhere">
            <span className="font-medium">{author}</span> <bdi>{content}</bdi>
          </span>
        </p>
      ))}
      {isActive && canEdit && !thread.isResolved ? (
        <CommentReply
          className="mt-2"
          onReply={(content) => reply(thread.id, content)}
        />
      ) : null}
      {canEdit ? <Actions thread={thread} comments={comments} /> : null}
    </li>
  );
}

/** Every thread in one list, also the resolved ones and those without text. */
export function CommentSidebar() {
  const { comments: labels } = useEditorMessages();
  const comments = useComments();
  const [filter, setFilter] = useState<Filter>('open');
  const names: Record<Filter, string> = {
    open: labels.open,
    resolved: labels.resolved,
    all: labels.all,
  };
  const shown = comments.threads.filter(filters[filter]);
  return (
    <EditorPanel
      side="end"
      aria-label={labels.panelTitle}
      className="sticky top-(--editor-view-top) max-h-(--editor-view-height) w-76 shrink-0 border-s border-separator bg-surface text-surface-foreground @max-xl/editor:top-auto @max-xl/editor:bottom-(--editor-view-bottom) @max-xl/editor:z-30 @max-xl/editor:-ms-[100%] @max-xl/editor:h-[calc(var(--editor-view-height)*0.5)] @max-xl/editor:w-full @max-xl/editor:self-end @max-xl/editor:border-s-0 @max-xl/editor:border-t"
    >
      <div className="absolute inset-0 flex flex-col">
        <ToggleButtonGroup
          isDetached
          disallowEmptySelection
          aria-label={labels.show}
          selectionMode="single"
          size="sm"
          className="w-full shrink-0 gap-1 border-b border-separator p-2"
          selectedKeys={[filter]}
          onSelectionChange={([key]) => setFilter(key as Filter)}
        >
          {(Object.keys(filters) as Filter[]).map((id) => (
            <ToggleButton
              key={id}
              id={id}
              variant="ghost"
              className="h-9 flex-1 gap-1.5 rounded-lg text-sm data-[selected=true]:bg-default data-[selected=true]:text-foreground"
            >
              {names[id]}
              <span className="text-xs text-muted tabular-nums">
                {comments.threads.filter(filters[id]).length}
              </span>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <ul
          aria-label={names[filter]}
          className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]"
        >
          {shown.length === 0 ? (
            <li className="px-4 py-3 text-sm text-muted">{labels.none}</li>
          ) : null}
          {shown.map((thread) => (
            <Thread key={thread.id} thread={thread} comments={comments} />
          ))}
        </ul>
      </div>
    </EditorPanel>
  );
}
