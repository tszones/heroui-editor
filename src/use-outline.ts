import type { LexicalEditor } from 'lexical';
import { useSyncExternalStore } from 'react';

import { type OutlineEntry, readOutline } from './outline.ts';

type OutlineCache = { signature: string; entries: OutlineEntry[] };

const cache = new WeakMap<LexicalEditor, OutlineCache>();
const emptyOutline: OutlineEntry[] = [];

/**
 * `getSnapshot` has to return the same array while the headings are unchanged,
 * or React keeps re-rendering. The signature is cheap to rebuild and the entry
 * array is only replaced when it actually changes.
 */
function snapshot(editor: LexicalEditor): OutlineEntry[] {
  const entries = readOutline(editor);
  const signature = entries
    .map((entry) => `${entry.key}:${entry.level}:${entry.text}`)
    .join('\n');
  const cached = cache.get(editor);
  if (cached && cached.signature === signature) return cached.entries;
  cache.set(editor, { signature, entries });
  return entries;
}

export function useOutline(editor: LexicalEditor): OutlineEntry[] {
  return useSyncExternalStore(
    (onChange) => editor.registerUpdateListener(onChange),
    () => snapshot(editor),
    () => emptyOutline
  );
}
