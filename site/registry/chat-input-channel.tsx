'use client';

import type { MentionSearch } from 'heroui-editor';
import {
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
  useEditorMessages,
} from 'heroui-editor/blocks';
import { ALargeSmall } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import {
  AttachButton,
  AttachmentList,
  ComposerButton,
  SendButton,
  SendError,
} from './composer-controls';
import { ComposerMenus } from './composer-menus';

const blocks = [links, lists, quotes, codeBlocks];

function Actions({
  children,
  isFormatting,
  onFormatting,
  searchPeople,
  ...options
}: ComposerOptions &
  Required<Pick<ComposerOptions, 'attachments'>> & {
    children?: ReactNode;
    isFormatting: boolean;
    onFormatting: () => void;
    searchPeople?: MentionSearch;
  }) {
  const composer = useComposer(options);
  const { commands } = useEditorMessages();
  return (
    <>
      <AttachmentList
        attachments={options.attachments}
        className="shrink-0 px-3 pt-2"
      />
      <SendError composer={composer} />
      <div className="flex shrink-0 items-center gap-0.5 p-1.5">
        <AttachButton attachments={options.attachments} />
        <ComposerButton
          label={commands.formatting}
          isPressed={isFormatting}
          className="text-muted"
          onPress={onFormatting}
        >
          <ALargeSmall aria-hidden="true" className="size-5!" />
        </ComposerButton>
        <ComposerMenus searchPeople={searchPeople} />
        {children}
        <div className="ms-auto">
          <SendButton composer={composer} />
        </div>
      </div>
    </>
  );
}

/**
 * A box for a team channel, with formatting on top. Enter sends, Shift+Enter
 * starts a new line; in a list or in code, Enter goes on.
 */
export function ChatInputChannel({
  onSend,
  upload,
  draft,
  searchPeople,
  label = 'Message',
  placeholder = 'Message the channel',
  children,
}: {
  onSend: (message: ComposerMessage, signal: AbortSignal) => unknown;
  /** Stores a file and returns its address. */
  upload?: AttachmentUploader;
  /** Keeps unsent text under this name, for example the id of the channel. */
  draft?: string;
  /** Finds people for `@`. */
  searchPeople?: MentionSearch;
  label?: string;
  placeholder?: string;
  /** Your own buttons beside the others. */
  children?: ReactNode;
}) {
  const attachments = useAttachments({ upload });
  const [isFormatting, setFormatting] = useState(true);
  return (
    <BlockEditor
      aria-label={label}
      blocks={blocks}
      placeholder={placeholder}
      // It grows upwards; without this the page would scroll along.
      className="[overflow-anchor:none] max-h-[min(24rem,50svh)] rounded-[min(0.75rem,calc(var(--radius)*1.5))] bg-surface text-surface-foreground transition-colors focus-within:border-foreground/25 data-dropping:border-accent data-dropping:bg-accent-soft"
      contentClassName="px-3.5 pt-3 pb-1 text-[0.9375rem] leading-6 [&_p]:mb-0"
      toolbar={
        isFormatting ? (
          <BlockToolbarRow className="overflow-x-auto border-b border-separator p-1 [scrollbar-width:none]">
            <FormatButtons formats={['bold', 'italic', 'strikethrough']} />
            <BlockTools blocks={blocks} />
          </BlockToolbarRow>
        ) : null
      }
    >
      <Actions
        attachments={attachments}
        draft={draft}
        isFormatting={isFormatting}
        onFormatting={() => setFormatting((now) => !now)}
        searchPeople={searchPeople}
        onSend={onSend}
      >
        {children}
      </Actions>
    </BlockEditor>
  );
}
