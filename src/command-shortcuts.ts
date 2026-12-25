import {
  COMMAND_PRIORITY_NORMAL,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { parseShortcut, type Shortcut } from './command-check.ts';
import type { CommandDefinition } from './define-command.ts';
import { isComposingKey } from './ime.ts';
import { letterOf } from './key-letter.ts';
import { isApplePlatform } from './platform.ts';
import { whileWriting } from './writing-on-demand.tsx';

const appleNames: Record<string, string> = {
  mod: '⌘',
  alt: '⌥',
  shift: '⇧',
};
const names: Record<string, string> = {
  mod: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
};
const keyNames: Record<string, string> = {
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
};

/** `Mod+Shift+D` as `⌘⇧D` on a Mac and `Ctrl+Shift+D` elsewhere. */
export function shortcutLabel(source: string, apple: boolean): string {
  const parts = source.split('+').map((part) => {
    const id = part.toLowerCase();
    return (apple ? appleNames : names)[id] ?? keyNames[id] ?? part;
  });
  return parts.join(apple ? '' : '+');
}

export function matchesShortcut(
  { mod, alt, shift, key }: Shortcut,
  event: KeyboardEvent,
  apple = isApplePlatform()
): boolean {
  const [held, other] = apple
    ? [event.metaKey, event.ctrlKey]
    : [event.ctrlKey, event.metaKey];
  if (held !== mod || other || event.altKey !== alt || event.shiftKey !== shift)
    return false;
  // AltGr reports Control and Alt too, and types characters such as # or @.
  if (event.getModifierState?.('AltGraph')) return false;
  if (letterOf(event) === (key === 'space' ? ' ' : key)) return true;
  // A letter in another place is another shortcut, as on French keyboards.
  if (/^[a-z\d]$/i.test(event.key)) return false;
  if (event.code === `Digit${key}`) return true;
  // Option and Shift change the character, so read the key itself as well.
  return (alt || shift) && event.code.toLowerCase() === `key${key}`;
}

/** Runs before the editor's own keys, which `defineCommand` keeps apart. */
export function registerCommandShortcuts(
  editor: LexicalEditor,
  commands: readonly CommandDefinition[]
): () => void {
  const bound = commands.flatMap((command) => {
    const shortcut = command.shortcut && parseShortcut(command.shortcut);
    return shortcut ? [{ command, shortcut }] : [];
  });
  if (bound.length === 0) return () => {};
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      if (!editor.isEditable() || isComposingKey(event)) return false;
      const found = bound.find(({ shortcut }) =>
        matchesShortcut(shortcut, event)
      );
      if (!found) return false;
      event.preventDefault();
      whileWriting(editor, ({ runCommand }) =>
        runCommand(editor, found.command)
      );
      return true;
    },
    COMMAND_PRIORITY_NORMAL
  );
}
