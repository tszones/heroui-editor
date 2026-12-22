'use client';

import { Button } from '@heroui/react';
import type { MentionSearch } from 'heroui-editor';
import {
  $isBlankDocument,
  type AttachmentUploader,
  BlockEditor,
  BlockToolbarRow,
  BlockTools,
  type ComposerMessage,
  type ComposerOptions,
  codeBlocks,
  FormatButtons,
  links,
  lists,
  quotes,
  useAttachments,
  useComposer,
  useEditorValue,
} from 'heroui-editor/blocks';
import { type ReactNode, useState } from 'react';
import { AttachButton, AttachmentList, SendError } from './composer-controls';
import { ComposerMenus } from './composer-menus';

const blocks = [links, lists, quotes, codeBlocks];

/** Slides open. What is hidden cannot be reached with the keyboard either. */
function Reveal({
  isOpen,
  children,
}: {
  isOpen: boolean;
  children: ReactNode;
}) {
  const isBlank = useEditorValue($isBlankDocument);
  const isShown = isOpen || !isBlank;
  return (
    <div
      inert={!isShown}
      className={`grid shrink-0 transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${isShown ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'}`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

function Actions({
  sendLabel,
  searchPeople,
  ...options
}: ComposerOptions &
  Required<Pick<ComposerOptions, 'attachments'>> & {
    sendLabel: string;
    searchPeople?: MentionSearch;
  }) {
  const { canSend, isSending, send, ...composer } = useComposer(options);
  return (
    <>
      <SendError composer={{ ...composer, canSend, isSending, send }} />
      <div className="flex items-center gap-1 p-2">
        <AttachButton attachments={options.attachments} />
        <ComposerMenus searchPeople={searchPeople} />
        <Button
          size="sm"
          className="ms-auto"
          isDisabled={!canSend}
          isPending={isSending}
          onPress={send}
        >
          {sendLabel}
        </Button>
      </div>
    </>
  );
}

/**
 * One line until somebody writes, then a box with formatting. Ctrl+Enter or
 * ⌘+Enter sends; unsent text is still there after a reload.
 */
export function CommentBox({
  onSend,
  upload,
  draft,
  searchPeople,
  label = 'Comment',
  placeholder = 'Leave a comment',
  sendLabel = 'Comment',
}: {
  /** Reject to keep the text and show that it was not sent. */
  onSend: (message: ComposerMessage, signal: AbortSignal) => unknown;
  /** Stores a file and returns its address. */
  upload?: AttachmentUploader;
  /** Keeps unsent text under this name, for example the id of the page. */
  draft?: string;
  /** Finds people for `@`. */
  searchPeople?: MentionSearch;
  label?: string;
  placeholder?: string;
  sendLabel?: string;
}) {
  const attachments = useAttachments({ upload });
  const [isFocused, setFocused] = useState(false);
  const isOpen = isFocused || attachments.items.length > 0;
  return (
    <div
      onFocus={() => setFocused(true)}
      onBlur={({ currentTarget, relatedTarget }) =>
        // Menus and tooltips open outside; the window can lose focus too.
        setFocused(
          relatedTarget === null
            ? !document.hasFocus()
            : currentTarget.contains(relatedTarget)
        )
      }
    >
      <BlockEditor
        aria-label={label}
        blocks={blocks}
        placeholder={placeholder}
        className="scroll-my-3 max-h-[min(28rem,60svh)] bg-surface text-surface-foreground transition-colors focus-within:border-foreground/25 data-dropping:border-accent data-dropping:bg-accent-soft"
        contentClassName={`px-3.5 py-2.5 text-[0.9375rem] leading-6 transition-[min-height] duration-200 ease-out motion-reduce:transition-none [&_p]:mb-0 ${isOpen ? 'min-h-24' : 'min-h-11'}`}
        toolbar={
          <Reveal isOpen={isOpen}>
            <BlockToolbarRow className="overflow-x-auto border-b border-separator p-1 [scrollbar-width:none]">
              <FormatButtons formats={['bold', 'italic', 'code']} />
              <BlockTools blocks={blocks} />
            </BlockToolbarRow>
          </Reveal>
        }
      >
        <AttachmentList
          attachments={attachments}
          className="shrink-0 px-3 pt-2"
        />
        <Reveal isOpen={isOpen}>
          <Actions
            attachments={attachments}
            clearOn="success"
            draft={draft}
            searchPeople={searchPeople}
            sendLabel={sendLabel}
            sendOn="mod-enter"
            onSend={onSend}
          />
        </Reveal>
      </BlockEditor>
    </div>
  );
}
