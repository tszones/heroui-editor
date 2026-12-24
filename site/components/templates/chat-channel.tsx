import { Avatar, useLocale } from '@heroui/react';
import { Hash } from 'lucide-react';
import { useMessages } from '../../i18n/provider.tsx';
import { ChatInputChannel } from '../../registry/chat-input-channel.tsx';
import {
  plainEntry,
  SentMessage,
  sentEntry,
  Thread,
  useThread,
} from './chat-thread.tsx';
import { usePeople } from './use-people.ts';

const timeFormats = new Map<string, Intl.DateTimeFormat>();

function timeFormat(locale: string): Intl.DateTimeFormat {
  let format = timeFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    timeFormats.set(locale, format);
  }
  return format;
}

export function ChatChannel() {
  const { label, messages, placeholder, title, you } =
    useMessages().templateStyles.chat.channel;
  const { locale } = useLocale();
  const searchPeople = usePeople();
  const { entries, add } = useThread(() =>
    messages.map(({ from, text, time }) => plainEntry(from, text, time))
  );
  const now = () => timeFormat(locale).format();
  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-separator px-5 text-sm font-semibold">
        <Hash aria-hidden="true" className="size-4 text-muted" />
        {title}
      </header>
      <Thread label={title} className="gap-5 px-5 py-5 text-[0.9375rem]">
        {entries.map((entry) => (
          <article key={entry.id} className="flex gap-3">
            <Avatar size="sm" className="size-9 shrink-0 rounded-lg text-xs">
              <Avatar.Fallback>
                {(entry.from || you).slice(0, 1)}
              </Avatar.Fallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="flex items-baseline gap-2 text-sm leading-5 font-semibold">
                {entry.from || you}
                <time className="text-xs font-normal text-muted">
                  {entry.time}
                </time>
              </p>
              <SentMessage entry={entry} />
            </div>
          </article>
        ))}
      </Thread>
      <div className="shrink-0 px-3 pb-3 sm:px-5 sm:pb-5">
        <ChatInputChannel
          draft="templates-channel"
          label={label}
          placeholder={placeholder}
          searchPeople={searchPeople}
          onSend={(message) => add(sentEntry(message, now()))}
        />
      </div>
    </>
  );
}
