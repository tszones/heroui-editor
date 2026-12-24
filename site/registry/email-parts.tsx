'use client';

import { Button, Disclosure, useLocale } from '@heroui/react';
import type { Attachment, ComposerMessage } from 'heroui-editor/blocks';
import { renderEmailHtml, renderEmailText } from 'heroui-editor/reader';
import { Ellipsis } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';

/** The mail that gets answered. */
export interface OriginalEmail {
  from: string;
  address: string;
  subject: string;
  /** Anything `new Date()` reads. */
  date: string;
  text: string;
  /** Quoted as it came. Only the text is shown on your page. */
  html?: string;
}

/** Ready for the service that sends your mail. */
export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments: readonly Attachment[];
}

export interface EmailLabels {
  to: string;
  subject: string;
  reply: string;
  placeholder: string;
  send: string;
  signature: string;
  original: string;
  remove: string;
  /** `{date}` and `{name}` are filled in. */
  wrote: string;
}

export const englishEmail: EmailLabels = {
  to: 'To',
  subject: 'Subject',
  reply: 'Your reply',
  placeholder: 'Write a reply',
  send: 'Send',
  signature: 'Signature',
  original: 'Original message',
  remove: 'Leave out',
  wrote: 'On {date}, {name} wrote:',
};

const answered = /^\s*(re|aw|sv|antw|回复|答复|返信)\s*[:：]/i;

export const replySubject = (subject: string) =>
  answered.test(subject) ? subject : `Re: ${subject}`;

const never = () => () => {};
const dateFormats = new Map<string, Intl.DateTimeFormat>();

function replyDateFormat(locale: string, timeZone: string | undefined) {
  const key = `${locale}|${timeZone ?? ''}`;
  let format = dateFormats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    });
    dateFormats.set(key, format);
  }
  return format;
}

/** The reader's own, once the page runs in a browser. */
const ownZone = () => undefined;
const serverZone = () => 'UTC';

/** What goes below the text, and the finished mail. */
export function useReply(
  original: OriginalEmail,
  signature: string | undefined,
  labels: EmailLabels
) {
  const { locale } = useLocale();
  const [hasQuote, setQuote] = useState(true);
  const [isSigned, setSigned] = useState(true);
  const timeZone = useSyncExternalStore(never, ownZone, serverZone);
  const date = replyDateFormat(locale, timeZone).format(
    new Date(original.date)
  );
  const intro = labels.wrote
    .replace('{date}', date)
    .replace('{name}', original.from);
  const options = {
    signature: isSigned ? signature : undefined,
    quote: hasQuote ? { ...original, intro } : undefined,
  };
  return {
    date,
    intro,
    hasQuote,
    leaveOutQuote: () => setQuote(false),
    isSigned,
    setSigned,
    write: (
      { document, attachments }: ComposerMessage,
      subject = replySubject(original.subject)
    ): OutgoingEmail => ({
      to: original.address,
      subject,
      html: renderEmailHtml(document, options),
      text: renderEmailText(document, options),
      attachments,
    }),
  };
}

export type Reply = ReturnType<typeof useReply>;

/** The lines that end every mail. */
export function Signature({
  reply,
  children,
  className = '',
}: {
  reply: Reply;
  children?: string;
  className?: string;
}) {
  if (!children || !reply.isSigned) return null;
  return (
    <p
      className={`shrink-0 text-sm leading-6 whitespace-pre-line text-muted ${className}`}
    >
      {children}
    </p>
  );
}

/** The original, folded away behind three dots. */
export function QuotedEmail({
  original,
  reply,
  labels,
  className = '',
}: {
  original: OriginalEmail;
  reply: Reply;
  labels: EmailLabels;
  className?: string;
}) {
  if (!reply.hasQuote) return null;
  return (
    <Disclosure className={`shrink-0 ${className}`}>
      <Disclosure.Heading>
        <Button
          isIconOnly
          slot="trigger"
          size="sm"
          variant="tertiary"
          aria-label={labels.original}
          className="h-5 w-9 min-w-9 pointer-coarse:h-8 pointer-coarse:w-12"
        >
          <Ellipsis aria-hidden="true" className="size-4" />
        </Button>
      </Disclosure.Heading>
      <Disclosure.Content>
        <Disclosure.Body className="flex flex-col items-start -mx-2 gap-2 pt-1 text-sm leading-6 text-muted">
          <p>{reply.intro}</p>
          <blockquote className="border-s-2 border-border ps-3 whitespace-pre-line">
            {original.text}
          </blockquote>
          <Button size="sm" variant="tertiary" onPress={reply.leaveOutQuote}>
            {labels.remove}
          </Button>
        </Disclosure.Body>
      </Disclosure.Content>
    </Disclosure>
  );
}
