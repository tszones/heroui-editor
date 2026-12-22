'use client';

import {
  type AttachmentUploader,
  BlockEditor,
  type ComposerMessage,
  type ComposerOptions,
  codeBlocks,
  links,
  lists,
  useAttachments,
  useComposer,
} from 'heroui-editor/blocks';
import {
  type Comment,
  CommentAvatar,
  CommentBody,
  CommentDate,
} from './comment-entry';
import {
  AttachButton,
  AttachmentList,
  SendButton,
  SendError,
} from './composer-controls';

const blocks = [links, lists, codeBlocks];

function Actions(
  options: ComposerOptions & Required<Pick<ComposerOptions, 'attachments'>>
) {
  const composer = useComposer(options);
  return (
    <>
      <div className="flex py-1">
        <AttachButton attachments={options.attachments} />
        <SendButton composer={composer} />
      </div>
      <div className="col-span-full empty:hidden [&>p]:px-0 [&>p]:pt-0 [&>p]:pb-3">
        <SendError composer={composer} />
      </div>
    </>
  );
}

/** The last line of a thread: writing and sending without a box around it. */
export function CommentReplyLine({
  onSend,
  upload,
  draft,
  label = 'Reply',
  placeholder = 'Reply',
}: {
  /** Reject to keep the text and show that it was not sent. */
  onSend: (message: ComposerMessage, signal: AbortSignal) => unknown;
  /** Stores a file and returns its address. */
  upload?: AttachmentUploader;
  /** Keeps unsent text under this name, for example the id of the thread. */
  draft?: string;
  label?: string;
  placeholder?: string;
}) {
  const attachments = useAttachments({ upload });
  return (
    <BlockEditor
      aria-label={label}
      blocks={blocks}
      placeholder={placeholder}
      className="grid scroll-my-3 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-end rounded-none border-0 bg-transparent text-inherit shadow-none data-dropping:bg-accent-soft [&>[data-editor-head]]:contents [&>[data-editor-scroll]]:max-h-60"
      contentClassName="px-0 py-2.5 pointer-coarse:py-3.5 text-[0.9375rem] leading-6 [&_p]:mb-0"
      toolbar={
        <AttachmentList
          attachments={attachments}
          className="col-span-full pt-3"
        />
      }
    >
      <Actions
        attachments={attachments}
        clearOn="success"
        draft={draft}
        sendOn="mod-enter"
        onSend={onSend}
      />
    </BlockEditor>
  );
}

/** A comment and its replies on one card, with a line to answer at the end. */
export function CommentThread({
  comments,
  author,
  ...reply
}: Parameters<typeof CommentReplyLine>[0] & {
  /** The first one started the thread. */
  comments: readonly Comment[];
  /** Whose picture goes beside the reply line. */
  author: Pick<Comment, 'author' | 'image'>;
}) {
  return (
    <section className="rounded-[min(1rem,calc(var(--radius)*2))] border border-separator bg-surface text-surface-foreground shadow-surface">
      <ol>
        {comments.map((comment) => (
          <li
            key={comment.id}
            className="flex flex-col gap-1.5 border-b border-separator px-4 py-3.5"
          >
            <p className="flex items-center gap-2 text-sm font-medium">
              <CommentAvatar
                author={comment.author}
                image={comment.image}
                className="size-6 text-[0.625rem]"
              />
              {comment.author}
              <CommentDate value={comment.createdAt} />
            </p>
            <CommentBody comment={comment} />
          </li>
        ))}
      </ol>
      <div className="flex items-start gap-2 ps-4 pe-2">
        <CommentAvatar
          {...author}
          className="mt-2.5 pointer-coarse:mt-3.5 size-6 text-[0.625rem]"
        />
        <CommentReplyLine {...reply} />
      </div>
    </section>
  );
}
