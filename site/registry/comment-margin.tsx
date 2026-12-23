'use client';

import { Avatar, Button } from '@heroui/react';
import {
  type CommentItem,
  CommentRail,
  CommentReply,
  type CommentsState,
  CommentTime,
  useEditorMessages,
  useMessageFormat,
} from 'heroui-editor';
import { Check } from 'lucide-react';

function Card({
  thread,
  comments,
}: {
  thread: CommentItem;
  comments: CommentsState;
}) {
  const { comments: labels } = useEditorMessages();
  const format = useMessageFormat();
  const isActive = thread.id === comments.activeId;
  const shown = thread.comments.filter(({ deleted }) => !deleted);
  // Closed cards show the first comment and how many follow.
  const visible = isActive ? shown : shown.slice(0, 1);
  return (
    <article
      data-active={isActive || undefined}
      className="rounded-2xl border border-separator bg-surface p-3 text-surface-foreground transition-shadow data-active:border-transparent data-active:bg-overlay data-active:shadow-overlay motion-reduce:transition-none"
    >
      <button
        type="button"
        aria-current={isActive ? 'true' : undefined}
        className="block w-full cursor-pointer rounded-lg text-start outline-none focus-visible:ring-2 focus-visible:ring-focus"
        onClick={() => comments.select(thread.id)}
      >
        <span className="sr-only">
          {format(labels.goToComment, { quote: thread.quote })}
        </span>
        {visible.map(({ id, author, content, timestamp }) => (
          <span key={id} className="mb-2.5 flex gap-2 last:mb-0">
            <Avatar size="sm" className="size-6 shrink-0 text-[0.625rem]">
              <Avatar.Fallback>{author.slice(0, 1)}</Avatar.Fallback>
            </Avatar>
            <span className="min-w-0 flex-1 text-sm leading-5">
              <span className="flex items-baseline gap-1.5">
                <span className="truncate font-medium">{author}</span>
                <CommentTime
                  timestamp={timestamp}
                  className="shrink-0 text-xs text-muted"
                />
              </span>
              <span
                className={`wrap-anywhere ${isActive ? '' : 'line-clamp-2'}`}
              >
                {content}
              </span>
            </span>
          </span>
        ))}
        {!isActive && shown.length > 1 ? (
          <span className="mt-1.5 block ps-8 text-xs text-muted">
            {format(labels.moreReplies, { count: shown.length - 1 })}
          </span>
        ) : null}
      </button>
      {isActive && comments.canEdit ? (
        <div className="mt-2.5 flex items-center gap-1.5">
          <CommentReply
            className="min-w-0 flex-1"
            onReply={(content) => comments.reply(thread.id, content)}
          />
          <Button
            isIconOnly
            size="sm"
            variant="tertiary"
            aria-label={labels.resolve}
            className="size-9 min-w-9 rounded-full"
            onPress={() => comments.resolve(thread.id)}
          >
            <Check aria-hidden="true" className="size-4" />
          </Button>
        </div>
      ) : null}
    </article>
  );
}

/**
 * Cards in the margin, each level with its words. On a phone only the open
 * one shows, along the bottom.
 */
export function CommentMargin() {
  return (
    <CommentRail className="relative w-68 shrink-0 overflow-hidden px-3 @max-2xl/editor:sticky @max-2xl/editor:bottom-(--editor-view-bottom) @max-2xl/editor:z-30 @max-2xl/editor:-ms-[100%] @max-2xl/editor:w-full @max-2xl/editor:self-end @max-2xl/editor:overflow-visible @max-2xl/editor:pb-3 @max-2xl/editor:**:data-comment-card:static! @max-2xl/editor:**:data-comment-card:not-data-active:hidden @max-2xl/editor:**:data-comment-rail:transform-none!">
      {(thread, comments) => <Card thread={thread} comments={comments} />}
    </CommentRail>
  );
}
