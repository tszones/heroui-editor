import type { BlockType } from './blocks.ts';
import { type KeyNames, shortcutText } from './shortcut-text.ts';

/** Digit pressed with Command Option, or Control Shift or Alt outside macOS. */
export const blockShortcutDigits: Readonly<Record<string, number>> = {
  paragraph: 0,
  h1: 1,
  h2: 2,
  h3: 3,
  h4: 4,
  h5: 5,
  h6: 6,
};

/** On Windows these keyboards type `²`, `{` or `#` with Control, Alt and a digit. */
const typesWithAlt = /^(?:de|es|fr|it|pt)\b/i;

export function blockShortcutLabel(
  type: BlockType,
  apple: boolean,
  keys: KeyNames,
  locale = ''
): string | undefined {
  const digit = blockShortcutDigits[type];
  if (digit === undefined) return undefined;
  if (apple) return `⌘⌥${digit}`;
  const held = typesWithAlt.test(locale) ? 'Shift' : 'Alt';
  return shortcutText(`Ctrl+${held}+${digit}`, keys);
}
