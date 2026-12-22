import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  type ReactNode,
  useContext,
  useId,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import { useEditorMessages } from './editor-messages.tsx';
import { useOverlayRoot } from './fullscreen.tsx';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { OverlayContext } from './overlay-scope.tsx';
import type { SlashItem } from './slash-menu-items.ts';
import { TriggerMenuPanel } from './slash-menu-panel.tsx';
import { SlashMenuProvider } from './slash-menu-state.tsx';
import { TriggerMenuController } from './trigger-menu-controller.ts';
import type { SuggestionMenusProps } from './trigger-menu-types.ts';

/** Host-defined trigger menus. Render inside a Lexical composer or use Editor.suggestionMenus. */
export function SuggestionMenus({ menus, disabled }: SuggestionMenusProps) {
  return disabled || menus.length === 0 ? null : <MenuSession menus={menus} />;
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
