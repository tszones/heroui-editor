import type { LexicalEditor } from 'lexical';
import { useCallback, useContext, useSyncExternalStore } from 'react';
import { OverlayRoot } from './fullscreen.tsx';

/**
 * Where the editor renders its own menus: the page, the dialog around the
 * editor, or the frame that covers the page. A modal dialog covers the rest of
 * the page and turns it off. HeroUI overlays need no help, they open above all
 * by themselves. On the server and while the page starts it is null.
 */
export function useOverlayRoot(editor: LexicalEditor): HTMLElement | null {
  const root = useContext(OverlayRoot);
  const subscribe = useCallback(
    (notify: () => void) => editor.registerRootListener(() => notify()),
    [editor]
  );
  const around = useSyncExternalStore(
    subscribe,
    () =>
      editor.getRootElement()?.closest<HTMLElement>(dialogs) ?? document.body,
    () => null
  );
  return around && (root ?? around);
}

const dialogs = 'dialog, [role="dialog"], [role="alertdialog"]';
