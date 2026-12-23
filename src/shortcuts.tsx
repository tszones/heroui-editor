import type { ComponentPropsWithRef } from 'react';
import { useFirstMessages } from './first-messages.tsx';
import { letterOf } from './key-letter.ts';
import { hasCommandKey, useApplePlatform } from './platform.ts';
import { type KeyNames, shortcutText } from './shortcut-text.ts';

interface Shortcut {
  key: string;
  shift?: boolean;
}

/** Keys pressed with Command on Apple devices and Control everywhere else. */
export const shortcuts = {
  bold: { key: 'B' },
  italic: { key: 'I' },
  underline: { key: 'U' },
  strikethrough: { key: 'S', shift: true },
  code: { key: 'E' },
  link: { key: 'K' },
  find: { key: 'F' },
  undo: { key: 'Z' },
  redo: { key: 'Z', shift: true },
} as const satisfies Record<string, Shortcut>;

export type ShortcutId = keyof typeof shortcuts;

function textOf(id: ShortcutId, apple: boolean, names: KeyNames): string {
  const { key, shift }: Shortcut = shortcuts[id];
  if (apple) return `⌘${shift ? '⇧' : ''}${key}`;
  return shortcutText(`Ctrl+${shift ? 'Shift+' : ''}${key}`, names);
}

/** Whether the pressed keys are this shortcut. */
export function isShortcut(
  id: ShortcutId,
  event: Pick<
    KeyboardEvent,
    'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'
  > & { code?: string }
): boolean {
  const { key, shift = false }: Shortcut = shortcuts[id];
  if (event.altKey || !hasCommandKey(event)) return false;
  return letterOf(event) === key.toLowerCase() && event.shiftKey === shift;
}

export const hasShortcut = (control: string): control is ShortcutId =>
  Object.hasOwn(shortcuts, control);

/**
 * Tells a screen reader the shortcut of a button. React Aria buttons drop
 * `aria-keyshortcuts`, so it goes on the element they render.
 */
export function useShortcut(id: ShortcutId | undefined) {
  const apple = useApplePlatform();
  const { keys: names } = useFirstMessages();
  if (!id) return { text: undefined, render: undefined };
  const { key, shift }: Shortcut = shortcuts[id];
  const keys = `${apple ? 'Meta' : 'Control'}+${shift ? 'Shift+' : ''}${key}`;
  return {
    text: textOf(id, apple, names),
    render: (props: ComponentPropsWithRef<'button'>) => (
      <button type="button" {...props} aria-keyshortcuts={keys} />
    ),
  };
}

/** What a tooltip says about a button with a shortcut. */
export function ShortcutTip({ label, text }: { label: string; text?: string }) {
  if (!text) return label;
  return (
    <>
      {label}{' '}
      <kbd dir="ltr" className="font-sans text-muted">
        {text}
      </kbd>
    </>
  );
}
