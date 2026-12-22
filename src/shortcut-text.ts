import type { EditorMessages } from './editor-messages.tsx';

export type KeyNames = EditorMessages['keys'];

/** `Ctrl+Shift+S` with the key names printed on that language's keyboards. */
export function shortcutText(shortcut: string, keys: KeyNames): string {
  return shortcut
    .split('+')
    .map((key) => (key in keys ? keys[key as keyof KeyNames] : key))
    .join('+');
}
