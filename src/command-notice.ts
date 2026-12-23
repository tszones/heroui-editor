import type { LexicalEditor } from 'lexical';
import type { LocalizedText } from './localized-text.ts';

/** What a command tells the writer while it runs, or when it failed. */
export interface CommandNotice {
  text: LocalizedText;
  tone: 'progress' | 'error';
}

const notices = new WeakMap<LexicalEditor, CommandNotice>();
const listeners = new WeakMap<LexicalEditor, Set<() => void>>();

export const readNotice = (editor: LexicalEditor) =>
  notices.get(editor) ?? null;

export function showNotice(
  editor: LexicalEditor,
  notice: CommandNotice | null
): void {
  if (notice) notices.set(editor, notice);
  else notices.delete(editor);
  for (const listener of listeners.get(editor) ?? []) listener();
}

export function watchNotice(editor: LexicalEditor, listener: () => void) {
  const all = listeners.get(editor) ?? new Set();
  listeners.set(editor, all.add(listener));
  return () => void all.delete(listener);
}
