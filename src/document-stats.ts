import { $getRoot, type EditorState } from 'lexical';
import { useSyncExternalStore } from 'react';

import { $isEmptyDocument } from './empty-document.ts';
import { countWords, measureText, type TextCounts } from './text-stats.ts';
import {
  type EditorInstanceOptions,
  useEditorInstance,
} from './use-editor-instance.ts';

export { measureText } from './text-stats.ts';

export interface DocumentStats extends TextCounts {
  /** Nothing but a blank first line. An image or a table is content. */
  isEmpty: boolean;
}

export function characterLimit(value?: number) {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

const emptyStats: DocumentStats = { words: 0, characters: 0, isEmpty: true };

export function $readDocumentStats(): DocumentStats {
  const text = $getRoot().getTextContent();
  const { cjk, other } = countWords(text);
  return {
    words: cjk + other,
    characters: measureText(text).characters,
    isEmpty: $isEmptyDocument(),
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

/** Live counts, also right after a saved document was loaded. */
export function useDocumentStats(
  options?: EditorInstanceOptions
): DocumentStats {
  const editor = useEditorInstance('useDocumentStats', options);

  return useSyncExternalStore(
    (onChange) => editor.registerUpdateListener(onChange),
    () => readDocumentStats(editor.getEditorState()),
    () => emptyStats
  );
}
