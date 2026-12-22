import type { InlineFormat } from './blocks.ts';
import type { EditorMessages } from './editor-messages.tsx';

export type KeyNames = EditorMessages['keys'];

/** `Ctrl+Shift+S` with the key names printed on that language's keyboards. */
export function shortcutText(shortcut: string, keys: KeyNames): string {
  return shortcut
    .split('+')
    .map((key) => (key in keys ? keys[key as keyof KeyNames] : key))
    .join('+');
}

const formatShortcuts: Partial<Record<InlineFormat, [string, string]>> = {
  bold: ['⌘B', 'Ctrl+B'],
  italic: ['⌘I', 'Ctrl+I'],
  underline: ['⌘U', 'Ctrl+U'],
  strikethrough: ['⌘⇧S', 'Ctrl+Shift+S'],
  code: ['⌘E', 'Ctrl+E'],
};

export function formatShortcutText(
  format: InlineFormat,
  apple: boolean,
  keys: KeyNames
): string | undefined {
  const label = formatShortcuts[format]?.[apple ? 0 : 1];
  return label && shortcutText(label, keys);
}
