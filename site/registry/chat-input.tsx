'use client';

import {
  CommandMenu,
  type CommandMenuItem,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
} from 'heroui-editor';
import {
  type AttachmentUploader,
  BlockEditor,
  type ComposerMessage,
  type ComposerOptions,
  codeBlocks,
  links,
  lists,
  quotes,
  useAttachments,
  useComposer,
} from 'heroui-editor/blocks';
import type { ReactNode } from 'react';
import {
  AttachButton,
  AttachmentList,
  SendButton,
  SendError,
} from './composer-controls';

const blocks = [lists, quotes, codeBlocks, links];

/** What `/` offers at the start of a message. Replace these, or pass `commands`. */
const samples: CommandMenuItem[] = [
  {
    id: 'summarize',
    name: 'Summarize',
    detail: 'The main points of a text',
    text: 'Summarize this in five points: ',
  },
  {
    id: 'rewrite',
    name: 'Rewrite',
    detail: 'Shorter and clearer',
    text: 'Rewrite this so it is shorter: ',
  },
  {
    id: 'explain',
    name: 'Explain',
    detail: 'In simple words',
    text: 'Explain this in simple words: ',
  },
];

function Actions({
  children,
  ...options
}: ComposerOptions &
  Required<Pick<ComposerOptions, 'attachments'>> & { children?: ReactNode }) {
  const composer = useComposer(options);
  return (
    <>
      <SendError composer={composer} />
      <div className="flex shrink-0 items-center gap-1 p-2">
        <AttachButton attachments={options.attachments} />
        <div className="ms-auto flex min-w-0 items-center gap-1">
          {children}
          <SendButton composer={composer} />
        </div>
      </div>
    </>
  );
}

/**
 * A chat box for an assistant. Enter sends, Shift+Enter starts a new line, `/`
 * lists commands. It grows with the text and then scrolls.
 */
export function ChatInput({
  onSend,
  upload,
  draft,
  commands = samples,
  label = 'Message',
  placeholder = 'Ask anything, or type / for commands',
  children,
}: {
  /** Return a promise to show Stop until the answer is complete. */
  onSend: (message: ComposerMessage, signal: AbortSignal) => unknown;
  /** Stores a file and returns its address. */
  upload?: AttachmentUploader;
  /** Keeps unsent text under this name, for example the id of the chat. */
  draft?: string;
  commands?: readonly CommandMenuItem[];
  label?: string;
  placeholder?: string;
  /** Your own controls beside Send, for example a model picker. */
  children?: ReactNode;
}) {
  const attachments = useAttachments({ upload });
  return (
    <BlockEditor
      aria-label={label}
      blocks={blocks}
      placeholder={placeholder}
      className="max-h-[min(22rem,50svh)] rounded-3xl bg-surface text-surface-foreground transition-colors focus-within:border-foreground/25 data-dropping:border-accent data-dropping:bg-accent-soft"
      contentClassName="px-5 pt-4 pb-1 [&_p]:mb-0"
      toolbar={
        <AttachmentList
          attachments={attachments}
          className="shrink-0 px-3 pt-3"
        />
      }
    >
      <Actions attachments={attachments} draft={draft} onSend={onSend}>
        {children}
      </Actions>
      <CommandMenu commands={commands}>
        {({ items }) => (
          <TriggerMenuPopover className="w-72 rounded-2xl border border-separator bg-overlay p-1.5 text-overlay-foreground shadow-overlay">
            <TriggerMenuList className="max-h-64 overflow-y-auto outline-none [scrollbar-width:thin]">
              {items.map((command) => (
                <TriggerMenuOption
                  key={command.id}
                  item={command}
                  className="flex min-h-9 cursor-pointer items-baseline gap-2.5 rounded-xl px-2.5 py-2 text-sm data-active:bg-default pointer-coarse:min-h-11"
                >
                  <span className="shrink-0 font-medium">/{command.name}</span>
                  <span className="min-w-0 truncate text-muted">
                    {command.detail}
                  </span>
                </TriggerMenuOption>
              ))}
            </TriggerMenuList>
          </TriggerMenuPopover>
        )}
      </CommandMenu>
    </BlockEditor>
  );
}
