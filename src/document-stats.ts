import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getRoot, type EditorState } from 'lexical';
import { useSyncExternalStore } from 'react';

import { countWords, type DocumentStats, measureText } from './text-stats.ts';

export { type DocumentStats, measureText } from './text-stats.ts';

export function characterLimit(value?: number) {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

const emptyStats: DocumentStats = { words: 0, characters: 0 };

export function $readDocumentStats(): DocumentStats {
  const text = $getRoot().getTextContent();
  const { cjk, other } = countWords(text);
  return {
    words: cjk + other,
    characters: measureText(text).characters,
  };
}

/**
 * Counts are derived from an editor state, and an editor state is immutable, so
 * one snapshot per state is enough. The cache keeps `useSyncExternalStore` from
 * seeing a new object on every render.
 */
const snapshots = new WeakMap<EditorState, DocumentStats>();

export function readDocumentStats(state: EditorState): DocumentStats {
  const cached = snapshots.get(state);
  if (cached) return cached;

  const stats = state.read($readDocumentStats);
  snapshots.set(state, stats);
  return stats;
}

/** Live counts for a status bar or a max-length guard. */
export function useDocumentStats(): DocumentStats {
  const [editor] = useLexicalComposerContext();

  return useSyncExternalStore(
    (onChange) => editor.registerUpdateListener(onChange),
    () => readDocumentStats(editor.getEditorState()),
    () => emptyStats
  );
}
