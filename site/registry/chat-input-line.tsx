'use client';

import {
  type AttachmentUploader,
  BlockEditor,
  type ComposerMessage,
  type ComposerOptions,
  links,
  useAttachments,
  useComposer,
} from 'heroui-editor/blocks';
import {
  AttachButton,
  AttachmentList,
  SendButton,
  SendError,
} from './composer-controls';

const blocks = [links];

function Send(options: ComposerOptions) {
  const composer = useComposer(options);
  return (
    <>
      <div className="p-1.5">
        <SendButton composer={composer} />
      </div>
      <div className="col-span-full empty:hidden [&>p]:pt-0 [&>p]:pb-3">
        <SendError composer={composer} />
      </div>
    </>
  );
}

/**
 * One line between two buttons, for support chats and phones. It grows up to
 * six lines; the buttons stay at the last one.
 */
export function ChatInputLine({
  onSend,
  upload,
  draft,
  label = 'Message',
  placeholder = 'Message',
}: {
  /** Return a promise to show Stop until the answer is complete. */
  onSend: (message: ComposerMessage, signal: AbortSignal) => unknown;
  /** Stores a file and returns its address. */
  upload?: AttachmentUploader;
  /** Keeps unsent text under this name, for example the id of the chat. */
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
      // It grows upwards; without this the page would scroll along.
      className="[overflow-anchor:none] grid grid-cols-[auto_minmax(0,1fr)_auto] items-end rounded-[min(1.5rem,calc(var(--radius)*3))] bg-surface text-surface-foreground transition-colors focus-within:border-foreground/25 data-dropping:border-accent data-dropping:bg-accent-soft [&>[data-editor-scroll]]:max-h-47 [&>[data-editor-head]]:contents"
      contentClassName="px-1 py-2.5 pointer-coarse:py-3.5 [&_p]:mb-0"
      toolbar={
        <>
          <AttachmentList
            attachments={attachments}
            className="col-span-full px-2.5 pt-2.5"
          />
          <div className="p-1.5">
            <AttachButton attachments={attachments} />
          </div>
        </>
      }
    >
      <Send attachments={attachments} draft={draft} onSend={onSend} />
    </BlockEditor>
  );
}
