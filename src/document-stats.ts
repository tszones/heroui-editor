import { $getRoot, type EditorState } from 'lexical';
import { useMemo, useSyncExternalStore } from 'react';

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

export interface LineCache {
  lines?: Map<string, TextCounts>;
}

/**
 * A newline breaks both words and graphemes and contributes no characters.
 * Formatting and node boundaries do neither. Keep only the last read's lines,
 * keyed by their exact text so a move, undo or delayed read is safe too.
 */
export function $readDocumentStats(cache: LineCache = {}): DocumentStats {
  const lines = new Map<string, TextCounts>();
  let words = 0;
  let characters = 0;
  for (const line of $getRoot().getTextContent().split('\n')) {
    if (!line) continue;
    let counts = lines.get(line) ?? cache.lines?.get(line);
    if (!counts) {
      const { cjk, other } = countWords(line);
      counts = { words: cjk + other, characters: measureText(line).characters };
    }
    lines.set(line, counts);
    words += counts.words;
    characters += counts.characters;
  }
  cache.lines = lines;
  return { words, characters, isEmpty: $isEmptyDocument() };
}

/**
 * Counts are derived from an editor state, and an editor state is immutable, so
 * one snapshot per state is enough. The cache keeps `useSyncExternalStore` from
 * seeing a new object on every render.
 */
const snapshots = new WeakMap<EditorState, DocumentStats>();

export function readDocumentStats(
  state: EditorState,
  cache?: LineCache
): DocumentStats {
  const cached = snapshots.get(state);
  if (cached) return cached;

  const stats = state.read(() => $readDocumentStats(cache));
  snapshots.set(state, stats);
  return stats;
}

/** Live counts, also right after a saved document was loaded. */
export function useDocumentStats(
  options?: EditorInstanceOptions
): DocumentStats {
  const editor = useEditorInstance('useDocumentStats', options);
  const cache = useMemo<LineCache>(() => ({}), [editor]);

  return useSyncExternalStore(
    (onChange) => editor.registerUpdateListener(onChange),
    () => readDocumentStats(editor.getEditorState(), cache),
    () => emptyStats
  );
}
