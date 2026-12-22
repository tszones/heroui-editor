import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useCallback, useSyncExternalStore } from 'react';
import { watchWritingHighlights } from './writing-highlights.ts';

/** Marks patterns and text over the limit while the surface is mounted. */
export function useWritingSurface(
  patterns: boolean,
  limit: number | undefined
) {
  const [editor] = useLexicalComposerContext();
  return useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      return watchWritingHighlights(editor, patterns, limit);
    },
    [editor, patterns, limit]
  );
}

const subscribeToHydration = () => () => {};

/**
 * Server HTML must not accept typing: React would find text it did not render
 * and discard it. The ref opens the surface in the commit that attaches the
 * editor, so `onEditorReady` can already focus it.
 */
export function useEditableAfterHydration() {
  const [editor] = useLexicalComposerContext();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      if (element && editor.isEditable()) element.contentEditable = 'true';
    },
    [editor]
  );
  const text = { ref, ariaMultiline: true };
  return hydrated ? text : { ...text, contentEditable: false };
}
