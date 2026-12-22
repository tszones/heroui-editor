import {
  $onUpdate,
  COMMAND_PRIORITY_HIGH,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { duplicateBlocks, moveBlocksBy } from './block-edit.ts';
import { revealSelected } from './block-focus.ts';
import { $selectionBlocks } from './block-range.ts';
import { isApplePlatform } from './platform.ts';
import { type KeyNames, shortcutText } from './shortcut-text.ts';

/** Block commands with a shortcut that works while writing. */
type WritingShortcut = 'duplicate' | 'moveUp' | 'moveDown' | 'menu';
/** The others need selected blocks. In the text they mean something else. */
export type BlockShortcut = WritingShortcut | 'copy' | 'delete';

const combos: Record<WritingShortcut, { code: string[]; shift: boolean }> = {
  duplicate: { code: ['KeyD'], shift: false },
  moveUp: { code: ['ArrowUp'], shift: true },
  moveDown: { code: ['ArrowDown'], shift: true },
  menu: { code: ['Slash', 'NumpadDivide'], shift: false },
};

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

function shortcutFor(event: KeyboardEvent): WritingShortcut | undefined {
  const modifier = isApplePlatform()
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
  if (!modifier || event.altKey) return undefined;
  return (Object.keys(combos) as WritingShortcut[]).find((id) => {
    const { code, shift } = combos[id];
    // The letter follows the keyboard layout, the arrows have no letter.
    const pressed =
      code.includes(event.code) ||
      (id === 'duplicate' && event.key.toLowerCase() === 'd') ||
      (id === 'menu' && event.key === '/');
    return pressed && shift === event.shiftKey;
  });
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
        moveBlocksBy(editor, keys, id === 'moveUp' ? 'up' : 'down');
        $onUpdate(() => revealSelected(editor));
      }
      return true;
    },
    COMMAND_PRIORITY_HIGH
  );
}
