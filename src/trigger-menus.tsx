import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useId, useMemo, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useEditorMessages } from './editor-messages.tsx';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { TriggerMenuPanel } from './slash-menu-panel.tsx';
import { TriggerMenuController } from './trigger-menu-controller.ts';
import type { SuggestionMenusProps } from './trigger-menu-types.ts';

/** Host-defined trigger menus. Render inside a Lexical composer or use Editor.suggestionMenus. */
export function SuggestionMenus({ menus, disabled }: SuggestionMenusProps) {
  return disabled || menus.length === 0 ? null : <MenuSession menus={menus} />;
}

type MenuSessionProps = { menus: readonly MenuSessionRule[] };

/** One active rule owns keyboard, async requests, focus, ARIA and the panel. */
export function MenuSession({ menus }: MenuSessionProps) {
  const [editor] = useLexicalComposerContext();
  const id = `editor-suggestions-${useId()}`;
  const controller = useMemo(
    () => new TriggerMenuController(editor, menus, id),
    [editor, menus, id]
  );
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getServerSnapshot
  );
  const { writing } = useEditorMessages();
  if (!state?.position) return null;
  const { menu, query } = state.match;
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
    document.body
  );
}
