'use client';

import { Button } from '@heroui/react';
import {
  type AttachmentUploader,
  BlockEditor,
  BlockToolbarRow,
  BlockTools,
  type ComposerOptions,
  FormatButtons,
  links,
  lists,
  quotes,
  useAttachments,
  useComposer,
} from 'heroui-editor/blocks';
import { Signature as SignatureIcon } from 'lucide-react';
import {
  AttachButton,
  AttachmentList,
  ComposerButton,
  SendError,
} from './composer-controls';
import {
  type EmailLabels,
  englishEmail,
  type OriginalEmail,
  type OutgoingEmail,
  QuotedEmail,
  type Reply,
  Signature,
  useReply,
} from './email-parts';

const blocks = [links, lists, quotes];

function Actions({
  labels,
  reply,
  ...options
}: ComposerOptions &
  Required<Pick<ComposerOptions, 'attachments'>> & {
    labels: EmailLabels;
    reply: Reply;
  }) {
  const composer = useComposer(options);
  return (
    <>
      <SendError composer={composer} />
      <div className="flex shrink-0 flex-wrap items-center gap-2 p-3">
        <Button
          isDisabled={!composer.canSend}
          isPending={composer.isSending}
          onPress={composer.send}
        >
          {labels.send}
        </Button>
        <BlockToolbarRow className="max-sm:order-first max-sm:basis-full">
          <FormatButtons formats={['bold', 'italic', 'underline']} />
          <BlockTools blocks={blocks} />
        </BlockToolbarRow>
        <div className="ms-auto flex shrink-0">
          <AttachButton attachments={options.attachments} />
          <ComposerButton
            className="text-muted"
            isPressed={reply.isSigned}
            label={labels.signature}
            onPress={() => reply.setSigned(!reply.isSigned)}
          >
            <SignatureIcon aria-hidden="true" className="size-4.5!" />
          </ComposerButton>
        </div>
      </div>
    </>
  );
}

/**
 * A reply below a mail: who gets it, the text, your signature, and the original
 * behind three dots. Ctrl+Enter or ⌘+Enter sends; unsent text stays.
 */
export function EmailReply({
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
    <BlockEditor
      aria-label={labels.reply}
      blocks={blocks}
      placeholder={labels.placeholder}
      className="bg-surface text-surface-foreground transition-colors focus-within:border-foreground/25 data-dropping:border-accent data-dropping:bg-accent-soft"
      contentClassName="min-h-24 px-4 pt-3 pb-2 text-[0.9375rem] leading-7 sm:px-4"
      toolbar={
        <p className="flex gap-2 border-b border-separator px-4 py-2.5 text-sm">
          <span className="text-muted">{labels.to}</span>
          <span className="min-w-0 truncate" title={original.address}>
            {original.from}
          </span>
        </p>
      }
    >
      <Signature className="px-4 pb-3" reply={reply}>
        {signature}
      </Signature>
      <QuotedEmail
        className="px-4 pb-2"
        labels={labels}
        original={original}
        reply={reply}
      />
      <AttachmentList
        attachments={attachments}
        className="shrink-0 px-4 pt-2"
      />
      <Actions
        attachments={attachments}
        clearOn="success"
        draft={draft}
        labels={labels}
        reply={reply}
        sendOn="mod-enter"
        onSend={(message, signal) => onSend(reply.write(message), signal)}
      />
    </BlockEditor>
  );
}
