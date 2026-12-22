'use client';

import { Button } from '@heroui/react';
import {
  type AttachmentUploader,
  BlockEditor,
  type ComposerOptions,
  links,
  lists,
  useAttachments,
  useComposer,
} from 'heroui-editor/blocks';
import { AttachButton, AttachmentList, SendError } from './composer-controls';
import {
  type EmailLabels,
  englishEmail,
  type OriginalEmail,
  type OutgoingEmail,
  Signature,
  useReply,
} from './email-parts';

const blocks = [links, lists];

function Actions({
  label,
  ...options
}: ComposerOptions &
  Required<Pick<ComposerOptions, 'attachments'>> & { label: string }) {
  const composer = useComposer(options);
  return (
    <>
      <SendError composer={composer} />
      <div className="flex shrink-0 items-center gap-2 p-3">
        <AttachButton attachments={options.attachments} />
        <Button
          className="ms-auto"
          isDisabled={!composer.canSend}
          isPending={composer.isSending}
          onPress={composer.send}
        >
          {label}
        </Button>
      </div>
    </>
  );
}

/**
 * The mail stays in view beside the answer, for support and long questions. It
 * is quoted below what you send. Ctrl+Enter or ⌘+Enter sends.
 */
export function EmailSplit({
  original,
  onSend,
  signature,
  upload,
  draft,
  labels = englishEmail,
}: {
  original: OriginalEmail;
  /** Reject to keep the text and show that it was not sent. */
  onSend: (email: OutgoingEmail, signal: AbortSignal) => unknown;
  signature?: string;
  /** Stores a file and returns its address. */
  upload?: AttachmentUploader;
  /** Keeps unsent text under this name, for example the id of the mail. */
  draft?: string;
  labels?: EmailLabels;
}) {
  const attachments = useAttachments({ upload });
  const reply = useReply(original, signature, labels);
  return (
    <div className="grid min-h-0 w-full flex-1 max-md:grid-rows-[auto_minmax(0,1fr)] md:grid-cols-2">
      <article
        aria-label={labels.original}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: It scrolls on its own, so the keyboard has to reach it.
        tabIndex={0}
        className="flex max-h-64 flex-col gap-4 overflow-y-auto border-separator p-5 outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset max-md:border-b md:max-h-none md:border-e md:p-7"
      >
        <header className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold tracking-tight text-balance">
            {original.subject}
          </h3>
          <p className="flex flex-wrap gap-x-2 text-sm text-muted">
            <span>{original.from}</span>
            <time dateTime={original.date}>{reply.date}</time>
          </p>
        </header>
        <p className="text-[0.9375rem] leading-7 whitespace-pre-line">
          {original.text}
        </p>
      </article>
      <BlockEditor
        aria-label={labels.reply}
        blocks={blocks}
        placeholder={labels.placeholder}
        toolbar={false}
        className="min-h-0 rounded-none border-0 bg-surface text-surface-foreground shadow-none data-dropping:bg-accent-soft"
        contentClassName="min-h-32 px-5 pt-5 pb-3 text-[0.9375rem] leading-7 sm:px-5 md:px-7 md:pt-7"
      >
        <Signature className="px-5 pb-2 md:px-7" reply={reply}>
          {signature}
        </Signature>
        <AttachmentList
          attachments={attachments}
          className="shrink-0 px-5 pt-2 md:px-7"
        />
        <Actions
          attachments={attachments}
          clearOn="success"
          draft={draft}
          label={labels.send}
          sendOn="mod-enter"
          onSend={(message, signal) => onSend(reply.write(message), signal)}
        />
      </BlockEditor>
    </div>
  );
}
