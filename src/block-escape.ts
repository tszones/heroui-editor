import type { LexicalEditor } from 'lexical';

const selecting = new WeakSet<LexicalEditor>();

/** Tells whether Escape selects the block with the caret. */
export const selectsBlocks = (editor: LexicalEditor) => selecting.has(editor);

/** From now on Escape selects blocks here. Returns the cleanup. */
export function claimEscape(editor: LexicalEditor): () => void {
  selecting.add(editor);
  return () => void selecting.delete(editor);
}
