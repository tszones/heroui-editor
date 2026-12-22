'use client';

import { Button, InputGroup, TextField } from '@heroui/react';
import {
  type AttachmentUploader,
  BlockEditor,
  type ComposerOptions,
  headings,
  links,
  lists,
  quotes,
  useAttachments,
  useComposer,
} from 'heroui-editor/blocks';
import { useState } from 'react';
import { AttachButton, AttachmentList, SendError } from './composer-controls';
import {
  type EmailLabels,
  englishEmail,
  type OriginalEmail,
  type OutgoingEmail,
  QuotedEmail,
  replySubject,
  Signature,
  useReply,
} from './email-parts';

const blocks = [headings, lists, links, quotes];

function Head({
  labels,
  to,
  subject,
  onSubject,
  ...options
}: ComposerOptions &
  Required<Pick<ComposerOptions, 'attachments'>> & {
    labels: EmailLabels;
    to: string;
    subject: string;
    onSubject: (subject: string) => void;
  }) {
  const composer = useComposer(options);
  return (
    // The row with Send stays on the screen in a long letter. A page with a fixed
    // header tells its height in `--editor-sticky-top`.
    <div className="contents">
      <div className="sticky top-(--editor-view-top) z-10 flex items-center gap-2 bg-background py-1">
        <p className="flex min-w-0 flex-1 gap-2 text-sm">
          <span className="text-muted">{labels.to}</span>
          <span className="truncate">{to}</span>
        </p>
        <AttachButton attachments={options.attachments} />
        <Button
          isDisabled={!composer.canSend}
          isPending={composer.isSending}
          onPress={composer.send}
        >
          {labels.send}
        </Button>
      </div>
      <TextField
        aria-label={labels.subject}
        value={subject}
        className="border-b border-separator pb-3"
        onChange={onSubject}
      >
        <InputGroup className="h-auto rounded-none border-0 bg-transparent shadow-none">
          <InputGroup.Input
            autoComplete="off"
            placeholder={labels.subject}
            className="p-0 text-2xl font-semibold tracking-tight"
          />
        </InputGroup>
      </TextField>
      <SendError composer={composer} />
    </div>
  );
}

/**
 * A letter on a page of its own, for answers that take a while to write.
 * Markdown makes the headings and lists. Ctrl+Enter or ⌘+Enter sends.
 */
export function EmailLetter({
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
  const [subject, setSubject] = useState(() => replySubject(original.subject));
  return (
    <BlockEditor
      aria-label={labels.reply}
      blocks={blocks}
      placeholder={labels.placeholder}
      className="[&>[data-editor-head]]:contents overflow-visible rounded-none border-0 bg-transparent text-inherit shadow-none"
      contentClassName="min-h-44 px-0 pt-6 pb-4 text-[1.0625rem] leading-8 sm:px-0"
      toolbar={
        <Head
          attachments={attachments}
          clearOn="success"
          draft={draft}
          isDisabled={subject.trim() === ''}
          labels={labels}
          sendOn="mod-enter"
          subject={subject}
          to={original.from}
          onSend={(message, signal) =>
            onSend(reply.write(message, subject.trim()), signal)
          }
          onSubject={setSubject}
        />
      }
    >
      <Signature reply={reply}>{signature}</Signature>
      <AttachmentList attachments={attachments} className="shrink-0 pt-5" />
      <QuotedEmail
        className="pt-5"
        labels={labels}
        original={original}
        reply={reply}
      />
    </BlockEditor>
  );
}
