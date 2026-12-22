import {
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { applyBlockType } from './block-commands.ts';
import type { BlockType } from './blocks.ts';
import { headingLevelsOf, offersBlock } from './heading-levels.ts';
import { isApplePlatform } from './platform.ts';
import { type KeyNames, shortcutText } from './shortcut-text.ts';

/** Digit pressed with Command Option, or Control Alt outside macOS. */
export const blockShortcutDigits: Readonly<Record<BlockType, number>> = {
  paragraph: 0,
  h1: 1,
  h2: 2,
  h3: 3,
  h4: 4,
  h5: 5,
  h6: 6,
};

export function blockShortcutLabel(
  type: BlockType,
  apple: boolean,
  keys: KeyNames
): string | undefined {
  const digit = blockShortcutDigits[type];
  if (digit === undefined) return undefined;
  return shortcutText(apple ? `⌘⌥${digit}` : `Ctrl+Alt+${digit}`, keys);
}

function blockTypeFor(event: KeyboardEvent): BlockType | undefined {
  const modifier = isApplePlatform()
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
  if (!modifier || !event.altKey || event.shiftKey) return undefined;
  // AltGr reports Control and Alt too, and types characters such as # or @.
  if (event.getModifierState?.('AltGraph')) return undefined;
  // Option changes `key` on macOS, so read the physical digit.
  const digit = /^Digit([0-6])$/.exec(event.code)?.[1];
  return Object.keys(blockShortcutDigits).find(
    (type) => String(blockShortcutDigits[type]) === digit
  );
}

export function registerBlockShortcuts(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      const type = blockTypeFor(event);
      if (!type || !offersBlock(type, headingLevelsOf(editor))) return false;
      event.preventDefault();
      applyBlockType(editor, type);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
