import type { LexicalEditor } from 'lexical';
import type { InlineDefinition } from './define-inline.ts';
import { inlineHost } from './inline-node.tsx';

/**
 * Puts something from `defineInline` at the caret, for a button or a command of
 * your own. The caret goes on behind it. `data` holds the fields that differ
 * from those a new one starts with. Rejects when the connection is gone.
 */
export async function insertInline<Data extends object>(
  editor: LexicalEditor,
  inline: InlineDefinition<Data>,
  data?: Partial<Data>
): Promise<void> {
  await inlineHost.start();
  const state = inlineHost.read();
  if (!('module' in state))
    throw new Error('insertInline: the download failed. Try again.');
  state.module.insertInline(editor, inline, data);
}
