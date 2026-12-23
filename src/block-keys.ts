import {
  $onUpdate,
  COMMAND_PRIORITY_HIGH,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { duplicateBlocks, moveBlocks } from './block-edit.ts';
import { revealSelected } from './block-focus.ts';
import { $selectionBlocks } from './block-runs.ts';
import { letterOf } from './key-letter.ts';
import { isApplePlatform } from './platform.ts';
import { type KeyNames, shortcutText } from './shortcut-text.ts';

/** Block commands with a shortcut that works while writing. */
type WritingShortcut = 'duplicate' | 'moveUp' | 'moveDown' | 'menu';
/** The others need selected blocks. In the text they mean something else. */
export type BlockShortcut = WritingShortcut | 'copy' | 'delete';

const labels: Record<BlockShortcut, [apple: string, other: string]> = {
  duplicate: ['⌘D', 'Ctrl+D'],
  moveUp: ['⌘⇧↑', 'Ctrl+Shift+↑'],
  moveDown: ['⌘⇧↓', 'Ctrl+Shift+↓'],
  menu: ['⌘/', 'Ctrl+/'],
  copy: ['⌘C', 'Ctrl+C'],
  delete: ['⌫', 'Del'],
};

export const blockShortcutText = (
  id: BlockShortcut,
  apple: boolean,
  keys: KeyNames
) => shortcutText(labels[id][apple ? 0 : 1], keys);

/**
 * Spanish and German keyboards have `/` above the 7, so Shift may be held. The
 * key in its place types `-` there, and Control with it makes the page smaller.
 */
const isSlash = ({ key, code, shiftKey }: KeyboardEvent) =>
  key === '/' || (code === 'Slash' && !shiftKey && !/^[\x20-\x7e]$/.test(key));

function shortcutFor(event: KeyboardEvent): WritingShortcut | undefined {
  const modifier = isApplePlatform()
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
  if (!modifier || event.altKey) return undefined;
  if (isSlash(event)) return 'menu';
  if (!event.shiftKey) return letterOf(event) === 'd' ? 'duplicate' : undefined;
  if (event.code === 'ArrowUp') return 'moveUp';
  return event.code === 'ArrowDown' ? 'moveDown' : undefined;
}

/** Whether a key opens the menu of what the caret is in. */
export const isBlockMenuKey = (event: KeyboardEvent): boolean =>
  shortcutFor(event) === 'menu';

/** Move, duplicate and open the menu without leaving the keyboard. */
export function registerBlockKeys(
  editor: LexicalEditor,
  openMenu: (keys: NodeKey[]) => void
): () => void {
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      const id = shortcutFor(event);
      if (!id || !editor.isEditable()) return false;
      const keys = $selectionBlocks().map((block) => block.getKey());
      if (keys.length === 0) return false;
      event.preventDefault();
      if (id === 'menu') openMenu(keys);
      else if (id === 'duplicate') duplicateBlocks(editor, keys);
      else {
        moveBlocks(editor, keys, id === 'moveUp' ? 'up' : 'down');
        $onUpdate(() => revealSelected(editor));
      }
      return true;
    },
    COMMAND_PRIORITY_HIGH
  );
}
