import { LexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor } from 'lexical';
import { useCallback, useContext, useRef, useSyncExternalStore } from 'react';
import {
  type EditorControlState,
  getEditorControlSnapshot,
  subscribeEditorControls,
} from './editor-control-store.ts';

export const missingEditorControlsError =
  'Editor toolbar controls must render inside <Editor> or a Lexical composer.';

export function useEditorComposer(): LexicalEditor {
  const context = useContext(LexicalComposerContext);
  if (!context) throw new Error(missingEditorControlsError);
  return context[0];
}

/**
 * Subscribes to the editor toolbar snapshot and re-renders only when the
 * selected value changes. Return a primitive, or pass `isEqual`, so a fresh
 * object on every read does not loop.
 */
export function useEditorSelector<T>(
  selector: (state: EditorControlState) => T,
  isEqual: (previous: T, next: T) => boolean = Object.is
): T {
  const editor = useEditorComposer();
  const selectorRef = useRef(selector);
  const equalRef = useRef(isEqual);
  const cache = useRef<{
    snapshot: EditorControlState;
    selected: T;
    selector: (state: EditorControlState) => T;
  } | null>(null);
  selectorRef.current = selector;
  equalRef.current = isEqual;

  const getSnapshot = (): T => {
    const snapshot = getEditorControlSnapshot(editor);
    const currentSelector = selectorRef.current;
    const cached = cache.current;
    if (
      cached &&
      cached.snapshot === snapshot &&
      cached.selector === currentSelector
    ) {
      return cached.selected;
    }
    const selected = currentSelector(snapshot);
    if (cached && equalRef.current(cached.selected, selected)) {
      cache.current = {
        snapshot,
        selected: cached.selected,
        selector: currentSelector,
      };
      return cached.selected;
    }
    cache.current = { snapshot, selected, selector: currentSelector };
    return selected;
  };

  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      subscribeEditorControls(editor, onStoreChange),
    [editor]
  );
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
