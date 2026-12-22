import { Button, TextField, useLocale } from '@heroui/react';
import { ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { isComposingKey } from './ime.ts';
import { Input } from './text-input.tsx';

/** One-line answer to a thread. Enter sends it. */
export function CommentReply({
  onReply,
  autoFocus,
  className,
}: {
  onReply: (content: string) => void;
  autoFocus?: boolean;
  className?: string;
}) {
  const { comments: labels } = useEditorMessages();
  const [value, setValue] = useState('');
  const send = () => {
    if (!value.trim()) return;
    onReply(value);
    setValue('');
  };
  return (
    <div className={className}>
      <TextField
        aria-label={labels.replyLabel}
        autoFocus={autoFocus}
        value={value}
        onChange={setValue}
        className="relative w-full"
      >
        <Input
          data-autofocus=""
          dir={value ? 'auto' : undefined}
          placeholder={labels.replyPlaceholder}
          className="h-9 w-full pe-10 text-sm"
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || isComposingKey(event)) return;
            event.preventDefault();
            send();
          }}
        />
        {value.trim() ? (
          <Button
            isIconOnly
            size="sm"
            aria-label={labels.reply}
            className="absolute end-1 top-1 size-7 min-w-7 rounded-full"
            onPress={send}
          >
            <ArrowUp aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
      </TextField>
    </div>
  );
}

const steps = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
  // Under a minute it says "now". "This minute" is not what people write.
  ['second', Number.POSITIVE_INFINITY],
] as const;

/** When a comment was written: "2 hours ago", or the date after a week. */
export function CommentTime({
  timestamp,
  className,
}: {
  timestamp: string;
  className?: string;
}) {
  const { locale } = useLocale();
  const time = Date.parse(timestamp);
  if (Number.isNaN(time)) return null;
  const age = Date.now() - time;
  const [unit, size] =
    steps.find(([, length]) => age >= length) ?? steps[steps.length - 1];
  const text =
    age > 7 * 86_400_000
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(time)
      : new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
          -Math.floor(Math.max(0, age) / size),
          unit
        );
  const exact = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(time);
  return (
    <time dateTime={timestamp} title={exact} className={className}>
      {text}
    </time>
  );
}
