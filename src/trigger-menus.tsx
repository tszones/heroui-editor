import {
  type ReactNode,
  useContext,
  useId,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import type { TriggerDefinition } from './define-command.ts';
import { triggerMenu } from './defined-trigger-menu.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { useOverlayRoot } from './fullscreen.tsx';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { OverlayContext } from './overlay-scope.tsx';
import type { SlashItem } from './slash-menu-items.ts';
import { TriggerMenuPanel } from './slash-menu-panel.tsx';
import { SlashMenuProvider } from './slash-menu-state.tsx';
import { TriggerMenuController } from './trigger-menu-controller.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLocalizedText } from './use-localized-text.ts';

/**
 * Menus made with `defineTrigger`, for a Lexical composer of your own. `Editor`
 * takes them in `extensions`. Keep the array stable between renders.
 */
export function TriggerMenus({
  triggers,
}: {
  triggers: readonly TriggerDefinition[];
}) {
  const editor = useEditorComposer();
  const text = useLocalizedText();
  const menus = useMemo(
    () => triggers.map((trigger) => triggerMenu(editor, trigger, text)),
    [editor, triggers, text]
  );
  return menus.length > 0 ? <MenuSession menus={menus} /> : null;
}

type MenuSessionProps = {
  menus: readonly MenuSessionRule[];
  slashItems?: readonly SlashItem[];
  /** Replaces the panel of the slash menu. */
  children?: ReactNode;
};

/** One active rule owns keyboard, async requests, focus and ARIA. */
export function useMenuController(menus: readonly MenuSessionRule[]) {
  const { keepOpen } = useContext(OverlayContext);
  const editor = useEditorComposer();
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

export function MenuSession({
  menus,
  slashItems = [],
  children,
}: MenuSessionProps) {
  const { controller, editor, id, state } = useMenuController(menus);
  const overlayRoot = useOverlayRoot();
  const { writing } = useEditorMessages();
  if (!state) return null;
  const { menu, query } = state.match;
  if (menu.kind === 'slash' && children != null)
    return (
      <SlashMenuProvider
        controller={controller}
        snapshot={state}
        source={slashItems}
      >
        {children}
      </SlashMenuProvider>
    );
  if (!state.position || !overlayRoot) return null;
  const rows = state.items.map((item, index) => ({
    ...item,
    id: `${index}:${item.id ?? ''}`,
    label: item.title,
    source: item,
  }));
  return createPortal(
    <TriggerMenuPanel
      id={id}
      kind={menu.kind}
      panel={controller.panel}
      items={rows}
      activeIndex={state.activeIndex}
      position={state.position}
      ariaLabel={menu.ariaLabel ?? writing.suggestions}
      emptyContent={menu.emptyContent ?? writing.noResults}
      pending={state.pending}
      scrollKey={query}
      onHover={controller.highlight}
      onSelect={(row) => controller.select(row.source)}
      renderItem={
        menu.renderItem
          ? (row, active) =>
              menu.renderItem?.({ item: row.source, active, query, editor })
          : undefined
      }
    />,
    overlayRoot
  );
}
