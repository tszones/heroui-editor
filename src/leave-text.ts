import type { LexicalEditor, NodeKey } from 'lexical';
import { frameOf, left } from './text-frame.ts';

/**
 * Steps out of the text without going anywhere else on the page: the box
 * around it takes the focus. Enter goes back to the block, Tab goes on.
 */
export function leaveText(editor: LexicalEditor, block?: NodeKey): void {
  const frame = frameOf(editor);
  if (!frame) {
    editor.blur();
    return;
  }
  if (block) left.set(editor, block);
  frame.focus({ preventScroll: true });
}
