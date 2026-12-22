import type { ComposerMessage } from 'heroui-editor/blocks';
import { useMessages } from '../../i18n/provider.tsx';
import { ChatInput } from '../../registry/chat-input.tsx';
import {
  plainDocument,
  plainEntry,
  SentMessage,
  sentEntry,
  Thread,
  useThread,
} from './chat-thread.tsx';

/** Shows a text piece by piece, the way a model writes, until `signal` stops it. */
async function typeOut(
  text: string,
  signal: AbortSignal,
  show: (part: string) => void
) {
  const pieces = text.match(/\S+\s*|\s+/gu) ?? [];
  const isLong = pieces.length > 60;
  let shown = '';
  for (const piece of pieces) {
    if (signal.aborted) return;
    shown += piece;
    show(shown);
    await new Promise((resolve) => setTimeout(resolve, isLong ? 15 : 60));
  }
}

export function ChatAssistant() {
  const { chat } = useMessages().templateStyles;
  const { label, messages, placeholder, reply, title } = chat.assistant;
  const { entries, add, change } = useThread(() =>
    messages.map((text, index) =>
      plainEntry(index % 2 ? 'assistant' : '', text)
    )
  );
  const onSend = async (message: ComposerMessage, signal: AbortSignal) => {
    add(sentEntry(message));
    const files = message.attachments.map(({ name }) => `[${name}]`);
    const code = [...files, message.markdown].filter(Boolean).join('\n');
    const id = crypto.randomUUID();
    add({ ...plainEntry('assistant', ''), id });
    await typeOut(`${reply}\u0000${code}`, signal, (part) => {
      const [text, received] = part.split('\u0000');
      change(id, plainDocument(text, received));
    });
  };
  return (
    <>
      <Thread
        label={title}
        className="mx-auto w-full max-w-[44rem] gap-7 px-5 pt-10 pb-8"
      >
        {entries.map((entry) =>
          entry.from ? (
            <SentMessage key={entry.id} entry={entry} />
          ) : (
            <div
              key={entry.id}
              className="flex max-w-[85%] flex-col gap-2 self-end rounded-3xl bg-default px-4.5 py-2.5"
            >
              <SentMessage entry={entry} />
            </div>
          )
        )}
      </Thread>
      <div className="mx-auto w-full max-w-[46rem] shrink-0 px-3 pb-3 sm:pb-5">
        <ChatInput
          commands={chat.commands}
          draft="templates-assistant"
          label={label}
          placeholder={placeholder}
          onSend={onSend}
        />
      </div>
    </>
  );
}
