import { useCallback, useRef, useSyncExternalStore } from 'react';
import {
  type EditorControlState,
  getEditorControlSnapshot,
  subscribeEditorControls,
} from './editor-control-store.ts';
import { useEditorComposer } from './use-editor-instance.ts';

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
  const cache = useRef<{
    snapshot: EditorControlState;
    selected: T;
    selector: (state: EditorControlState) => T;
  } | null>(null);

  const getSnapshot = (): T => {
    const snapshot = getEditorControlSnapshot(editor);
    const cached = cache.current;
    if (cached && cached.snapshot === snapshot && cached.selector === selector)
      return cached.selected;
    const selected = selector(snapshot);
    if (cached && isEqual(cached.selected, selected)) {
      cache.current = { snapshot, selected: cached.selected, selector };
      return cached.selected;
    }
    cache.current = { snapshot, selected, selector };
    return selected;
  };

  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      subscribeEditorControls(editor, onStoreChange),
    [editor]
  );
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
