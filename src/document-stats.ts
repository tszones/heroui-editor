import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getRoot, type EditorState, type LexicalEditor } from 'lexical';
import { useSyncExternalStore } from 'react';

export interface DocumentStats {
  words: number;
  characters: number;
}

const cjkPattern =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/g;
const wordPattern = /[\p{L}\p{N}][\p{L}\p{M}\p{N}_'’-]*/gu;

const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined;

/** Count user-visible characters and locate overflow in UTF-16 DOM offsets. */
export function measureText(text: string, limit = Infinity) {
  if (/^[\x20-\x7e]*$/.test(text)) {
    return { characters: text.length, cutoff: Math.min(limit, text.length) };
  }
  let characters = 0;
  let cutoff = 0;
  for (const part of segmenter?.segment(text) ?? text) {
    const value = typeof part === 'string' ? part : part.segment;
    if (characters < limit) cutoff += value.length;
    if (!/^[\r\n]+$/.test(value)) characters++;
  }
  return { characters, cutoff };
}

export function characterLimit(value?: number) {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

const emptyStats: DocumentStats = { words: 0, characters: 0 };

/**
 * Word and character counts. Words separate on whitespace, except CJK text,
 * where every character is a word and spacing is not used to separate them.
 */
export function $readDocumentStats(): DocumentStats {
  const text = $getRoot().getTextContent();
  const cjk = text.match(cjkPattern) ?? [];
  const otherWords = text.replace(cjkPattern, ' ').match(wordPattern) ?? [];

  return {
    words: cjk.length + otherWords.length,
    characters: measureText(text).characters,
  };
}

/**
 * Counts are derived from an editor state, and an editor state is immutable, so
 * one snapshot per state is enough. The cache keeps `useSyncExternalStore` from
 * seeing a new object on every render.
 */
const snapshots = new WeakMap<EditorState, DocumentStats>();

function readSnapshot(editor: LexicalEditor): DocumentStats {
  const state = editor.getEditorState();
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
    () => readSnapshot(editor),
    () => emptyStats
  );
}
