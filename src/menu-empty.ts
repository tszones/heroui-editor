import type { LexicalEditor } from 'lexical';
import { announce } from './announce.ts';

/** Whether the open menu of an editor had something to choose from. */
const hadItems = new WeakMap<LexicalEditor, boolean>();

/**
 * Says once that nothing matches any more. The menu closes or shows an empty
 * list then, and neither moves the focus.
 */
export function announceEmptyMenu(
  editor: LexicalEditor,
  query: string,
  count: number
): void {
  if (!query) hadItems.delete(editor);
  if (count === 0 && hadItems.get(editor))
    announce(editor, ({ writing }) => writing.noResults);
  hadItems.set(editor, count > 0);
}
