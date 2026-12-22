'use client';

import { Avatar, useLocale } from '@heroui/react';
import { type Attachment, useEditorMessages } from 'heroui-editor/blocks';
import { DocumentReader, type ReaderInput } from 'heroui-editor/reader';
import { FileText } from 'lucide-react';
import { type ReactNode, useSyncExternalStore } from 'react';

export interface Comment {
  id: string;
  author: string;
  /** Picture address. */
  image?: string;
  createdAt: Date | string | number;
  /** What the comment box handed to `onSend`. */
  document: ReaderInput;
  attachments?: readonly Pick<Attachment, 'id' | 'name' | 'preview' | 'url'>[];
}

const steps = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
] as const;

function everyMinute(tick: () => void) {
  const timer = setInterval(tick, 60_000);
  return () => clearInterval(timer);
}
const thisMinute = () => Math.floor(Date.now() / 60_000) * 60_000;
/** A page that is built ahead of time cannot know when it will be read. */
const unknown = () => null;

function relativeText(date: Date, now: number, locale: string) {
  const seconds = (date.getTime() - now) / 1000;
  const [unit, size] = steps.find(
    ([, length]) => Math.abs(seconds) >= length
  ) ?? ['second', Number.POSITIVE_INFINITY];
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
    Math.round(seconds / size),
    unit
  );
}

/** "2 hours ago" in the language of the page, with the date in a tooltip. */
export function CommentDate({ value }: { value: Comment['createdAt'] }) {
  const { locale } = useLocale();
  const now = useSyncExternalStore<number | null>(
    everyMinute,
    thisMinute,
    unknown
  );
  const date = new Date(value);
  const day = { dateStyle: 'medium', timeZone: 'UTC' } as const;
  return (
    <time
      dateTime={date.toISOString()}
      title={now === null ? undefined : date.toLocaleString(locale)}
      className="text-xs font-normal whitespace-nowrap text-muted"
    >
      {now === null
        ? date.toLocaleDateString(locale, day)
        : relativeText(date, now, locale)}
    </time>
  );
}

export function CommentAvatar({
  author,
  image,
  className = 'size-8',
}: {
  author: string;
  image?: string;
  className?: string;
}) {
  return (
    <Avatar size="sm" className={`shrink-0 text-xs ${className}`}>
      <Avatar.Image alt="" src={image} />
      <Avatar.Fallback>{author.slice(0, 1)}</Avatar.Fallback>
    </Avatar>
  );
}

/** The text without an editor around it, then its files. */
export function CommentBody({
  comment: { attachments = [], document, id },
}: {
  comment: Comment;
}) {
  const messages = useEditorMessages();
  return (
    <div className="flex min-w-0 flex-col gap-2 text-[0.9375rem] leading-6">
      {/* The reader is as tall as its parent, so it gets one of its own. */}
      <div>
        <DocumentReader
          document={document}
          idPrefix={`${id}-`}
          messages={messages}
        />
      </div>
      {attachments.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {attachments.map((file) => (
            <li key={file.id}>
              <a
                href={file.url ?? file.preview}
                target="_blank"
                rel="noreferrer"
              >
                {file.preview ? (
                  <img
                    alt={file.name}
                    src={file.url ?? file.preview}
                    className="max-h-48 max-w-full rounded-lg border border-separator object-cover"
                  />
                ) : (
                  <span className="flex h-10 max-w-56 items-center gap-2 rounded-lg border border-separator px-3 text-sm">
                    <FileText aria-hidden="true" className="size-4 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** One comment: who, when, and what. `children` go below, such as replies. */
export function CommentEntry({
  comment,
  children,
}: {
  comment: Comment;
  children?: ReactNode;
}) {
  const { author, createdAt, image } = comment;
  return (
    <article className="flex gap-3">
      <CommentAvatar author={author} image={image} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex min-h-8 flex-wrap items-center gap-x-2 text-sm font-medium">
          {author}
          <CommentDate value={createdAt} />
        </p>
        <CommentBody comment={comment} />
        {children}
      </div>
    </article>
  );
}
