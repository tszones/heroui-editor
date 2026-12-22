import { Avatar } from '@heroui/react';
import { useMessages } from '../../i18n/provider.tsx';
import { ChatInputLine } from '../../registry/chat-input-line.tsx';
import {
  plainEntry,
  SentMessage,
  sentEntry,
  Thread,
  useThread,
} from './chat-thread.tsx';

export function ChatSupport() {
  const { agent, label, messages, placeholder, sent, title } =
    useMessages().templateStyles.chat.support;
  const { entries, add } = useThread(() =>
    messages.map((text, index) => plainEntry(index % 2 ? '' : agent, text))
  );
  const isLastMine = entries.length > messages.length;
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[25rem] flex-1 flex-col border-separator sm:border-x">
      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-separator px-4">
        <Avatar size="sm" className="size-8 text-xs">
          <Avatar.Fallback>{agent.slice(0, 1)}</Avatar.Fallback>
        </Avatar>
        <p className="text-sm font-medium">
          {agent}
          <span className="block text-xs font-normal text-muted">{title}</span>
        </p>
      </header>
      <Thread label={title} className="gap-2 px-3 py-4 text-[0.9375rem]">
        {entries.map((entry) => (
          <div
            key={entry.id}
            data-mine={entry.from === '' || undefined}
            className="flex max-w-[82%] flex-col gap-2 self-start rounded-2xl bg-default px-3.5 py-2 data-mine:self-end data-mine:bg-accent-soft"
          >
            <SentMessage entry={entry} />
          </div>
        ))}
        {isLastMine ? (
          <p className="self-end pe-1 text-xs text-muted">{sent}</p>
        ) : null}
      </Thread>
      <div className="shrink-0 p-3 pt-1">
        <ChatInputLine
          draft="templates-support"
          label={label}
          placeholder={placeholder}
          onSend={(message) => add(sentEntry(message))}
        />
      </div>
    </div>
  );
}
