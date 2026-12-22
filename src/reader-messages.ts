import type { ReaderMessages } from './reader-types.ts';

/** English copy, equal to the editor's defaults. A test compares the two. */
export const readerMessageDefaults = {
  code: {
    copy: 'Copy',
    copyAria: 'Copy code',
    copied: 'Copied',
    copyFailed: 'Copy failed',
  },
  commands: {
    plainText: 'Plain text',
    diagram: 'Diagram',
    diagramError: 'Diagram error',
  },
  writing: { load: 'Load preview', rating: 'Rating' },
  table: { label: 'Table' },
};

export type ResolvedReaderMessages = typeof readerMessageDefaults;

export function resolveReaderMessages(
  messages: ReaderMessages = {}
): ResolvedReaderMessages {
  const base = readerMessageDefaults;
  return {
    code: { ...base.code, ...messages.code },
    commands: { ...base.commands, ...messages.commands },
    writing: { ...base.writing, ...messages.writing },
    table: { ...base.table, ...messages.table },
  };
}
