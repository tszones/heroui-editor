import { useCallback, useSyncExternalStore } from 'react';
import { useEditorComposer } from './use-editor-instance.ts';

const subscribeToHydration = () => () => {};

/**
 * Server HTML must not accept typing: React would find text it did not render
 * and discard it. The ref opens the surface in the commit that attaches the
 * editor, so `onEditorReady` can already focus it.
 */
export function useEditableAfterHydration() {
  const editor = useEditorComposer();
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
