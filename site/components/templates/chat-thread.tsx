import type { Attachment, ComposerMessage } from 'heroui-editor/blocks';
import {
  DocumentReader,
  type ReaderInput,
  type ReaderMessages,
} from 'heroui-editor/reader';
import { FileText } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useEditorMessages } from '../../../src/editor-messages.tsx';

export interface ChatEntry {
  id: string;
  /** Empty for the visitor. */
  from: string;
  time?: string;
  document: ReaderInput;
  attachments: readonly Attachment[];
}

const paragraph = (text: string) => ({
  type: 'paragraph',
  version: 1,
  children: [{ type: 'text', version: 1, text }],
});

const codeBlock = (text: string) => ({
  type: 'code',
  version: 1,
  children: [{ type: 'text', version: 1, text }],
});

/** Plain sentences in the shape the editor saves. */
export function plainDocument(text: string, code = ''): ReaderInput {
  const children = [paragraph(text), ...(code ? [codeBlock(code)] : [])];
  return JSON.stringify({ root: { type: 'root', version: 1, children } });
}

export function plainEntry(from: string, text: string, time?: string) {
  const document = plainDocument(text);
  return { id: `${from}-${text}`, from, time, document, attachments: [] };
}

export function sentEntry(message: ComposerMessage, time?: string): ChatEntry {
  const { document, attachments } = message;
  return { id: crypto.randomUUID(), from: '', time, document, attachments };
}

/** Messages of a conversation, newest last. */
export function useThread(start: () => ChatEntry[]) {
  const [entries, setEntries] = useState(start);
  const add = (entry: ChatEntry) => setEntries((all) => [...all, entry]);
  const change = (id: string, document: ReaderInput) =>
    setEntries((all) =>
      all.map((entry) => (entry.id === id ? { ...entry, document } : entry))
    );
  return { entries, add, change };
}

function isEmpty(document: ReaderInput) {
  const text =
    typeof document === 'string' ? document : JSON.stringify(document);
  return !text.includes('"text":"');
}

function SentFiles({ files }: { files: readonly Attachment[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {files.map(({ id, name, preview, url }) => (
        <li key={id}>
          {preview ? (
            <img
              alt={name}
              src={url ?? preview}
              className="max-h-44 max-w-full rounded-xl object-cover"
            />
          ) : (
            <span className="flex h-11 max-w-56 items-center gap-2 rounded-xl border border-separator px-3 text-sm">
              <FileText aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{name}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** What was sent: files, then the text without an editor around it. */
export function SentMessage({
  entry: { attachments, document, id },
}: {
  entry: ChatEntry;
}) {
  const messages: ReaderMessages = useEditorMessages();
  return (
    <>
      {attachments.length > 0 ? <SentFiles files={attachments} /> : null}
      {isEmpty(document) ? null : (
        // The reader is as tall as its parent, which is right for a page.
        <div className="min-w-0">
          <DocumentReader
            document={document}
            idPrefix={`${id}-`}
            messages={messages}
          />
        </div>
      )}
    </>
  );
}

/** Stays at the newest message, also while one is still growing. */
export function Thread({
  children,
  label,
  className = '',
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="log"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: It scrolls.
      tabIndex={0}
      className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain [scrollbar-width:thin]"
    >
      <div className={`flex flex-col ${className}`}>{children}</div>
    </div>
  );
}
