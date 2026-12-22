'use client';

import { Button } from '@heroui/react';
import {
  BlockEditor,
  type ComposerMessage,
  type ComposerOptions,
  links,
  lists,
  quotes,
  useComposer,
} from 'heroui-editor/blocks';
import { type Comment, CommentBody, CommentDate } from './comment-entry';
import { SendError } from './composer-controls';

// No buttons for these: Markdown and the usual shortcuts write them.
const blocks = [links, lists, quotes];

function Post({
  sendLabel,
  ...options
}: ComposerOptions & { sendLabel: string }) {
  const composer = useComposer(options);
  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-foreground/20 pt-3 transition-colors group-focus-within:border-foreground [&>p]:px-0 [&>p]:pt-0">
      <SendError composer={composer} />
      <Button
        size="sm"
        variant="primary"
        className="ms-auto"
        isDisabled={!composer.canSend}
        isPending={composer.isSending}
        onPress={composer.send}
      >
        {sendLabel}
      </Button>
    </div>
  );
}

/** Text on a line, for the end of an article. Ctrl+Enter or ⌘+Enter posts it. */
export function CommentPlain({
  comments,
  onSend,
  draft,
  label = 'Comment',
  placeholder = 'What do you think?',
  sendLabel = 'Post',
}: {
  /** Newest first. */
  comments: readonly Comment[];
  /** Reject to keep the text and show that it was not sent. */
  onSend: (message: ComposerMessage, signal: AbortSignal) => unknown;
  /** Keeps unsent text under this name, for example the id of the article. */
  draft?: string;
  label?: string;
  placeholder?: string;
  sendLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-10">
      <BlockEditor
        aria-label={label}
        blocks={blocks}
        placeholder={placeholder}
        toolbar={false}
        className="group rounded-none border-0 bg-transparent text-inherit shadow-none"
        contentClassName="min-h-16 px-0 pt-0 pb-3 text-xl leading-8 [&_p]:mb-0"
      >
        <Post
          clearOn="success"
          draft={draft}
          sendLabel={sendLabel}
          sendOn="mod-enter"
          onSend={onSend}
        />
      </BlockEditor>
      <ol className="flex flex-col gap-8">
        {comments.map((comment) => (
          <li key={comment.id} className="flex flex-col gap-1.5">
            <p className="flex items-baseline gap-2.5 text-sm font-semibold">
              {comment.author}
              <CommentDate value={comment.createdAt} />
            </p>
            <CommentBody comment={comment} />
          </li>
        ))}
      </ol>
    </div>
  );
}
