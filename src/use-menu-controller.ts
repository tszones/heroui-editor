import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useContext, useId, useMemo, useSyncExternalStore } from 'react';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { TriggerMenuController } from './trigger-menu-controller.ts';

/** One active rule owns keyboard, async requests, focus and ARIA. */
export function useMenuController(menus: readonly MenuSessionRule[]) {
  const { keepOpen } = useContext(OverlayContext);
  const [editor] = useLexicalComposerContext();
  const id = `editor-suggestions-${useId()}`;
  const controller = useMemo(
    () => new TriggerMenuController(editor, menus, id),
    [editor, menus, id]
  );
  controller.keepOpen = keepOpen;
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getServerSnapshot
  );
  return { controller, editor, id, state };
}
