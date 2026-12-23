import {
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { blockShortcutDigits } from './block-shortcut-label.ts';
import { setBlockType } from './block-type-command.ts';
import type { BlockType } from './blocks.ts';
import { headingLevelsOf, offersBlock } from './heading-levels.ts';
import { isApplePlatform } from './platform.ts';

function blockTypeFor(event: KeyboardEvent): BlockType | undefined {
  const modifier = isApplePlatform()
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
  if (!modifier || event.altKey === event.shiftKey) return undefined;
  // Command, Shift and a digit take a picture of the screen.
  if (event.shiftKey && isApplePlatform()) return undefined;
  // AltGr reports Control and Alt too, and types characters such as # or @.
  if (event.getModifierState?.('AltGraph')) return undefined;
  // Option and Shift change `key`, so read the physical digit.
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
      setBlockType(editor, type);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
