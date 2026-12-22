import type { EditorState, LexicalEditor } from 'lexical';
import { useSyncExternalStore } from 'react';
import { $getPendingSuggestions } from './suggestion-resolve.ts';
import type { SuggestionSummary } from './suggestion-types.ts';
import {
  type EditorInstanceOptions,
  useEditorInstance,
} from './use-editor-instance.ts';

const snapshots = new WeakMap<EditorState, readonly SuggestionSummary[]>();
const none: readonly SuggestionSummary[] = [];

function snapshot(editor: LexicalEditor): readonly SuggestionSummary[] {
  const state = editor.getEditorState();
  const cached = snapshots.get(state);
  if (cached) return cached;
  const next = state.read($getPendingSuggestions);
  snapshots.set(state, next);
  return next;
}

/** Suggestions nobody has accepted or rejected yet, in document order. */
export function usePendingSuggestions(
  options?: EditorInstanceOptions
): readonly SuggestionSummary[] {
  const editor = useEditorInstance('usePendingSuggestions', options);
  return useSyncExternalStore(
    (onChange) => editor.registerUpdateListener(onChange),
    () => snapshot(editor),
    () => none
  );
}
