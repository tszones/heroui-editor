import { createCommand, type LexicalEditor } from 'lexical';

export const OPEN_LINK_COMMAND = createCommand<void>('OPEN_LINK_COMMAND');

/**
 * Edits the link at the caret or adds one to the selected words. Returns
 * false when no `LinkPanel` is mounted, so a toolbar can show its own field.
 */
export function openLink(editor: LexicalEditor): boolean {
  return editor.dispatchCommand(OPEN_LINK_COMMAND, undefined);
}
