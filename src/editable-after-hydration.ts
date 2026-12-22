import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useCallback, useSyncExternalStore } from 'react';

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
