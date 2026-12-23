import type { BlockType } from './blocks.ts';
import { type KeyNames, shortcutText } from './shortcut-text.ts';

/** Digit pressed with Command Option, or Control Alt outside macOS. */
export const blockShortcutDigits: Readonly<Record<string, number>> = {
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
