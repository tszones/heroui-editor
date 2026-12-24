import type { LexicalEditor } from 'lexical';
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { MenuSurfaceProvider } from './menu-surface-context.tsx';
import { OverlayContext } from './overlay-scope.tsx';
import {
  groupSlashMenu,
  recentSlashItems,
  type SlashMenuGroup,
  type SlashMenuItem,
  slashMenuItem,
} from './slash-menu-groups.ts';
import type { SlashItem } from './slash-menu-items.ts';
import type { TriggerMenuController } from './trigger-menu-controller.ts';
import type { TriggerMenuSnapshot } from './trigger-menu-snapshot.ts';

export interface SlashMenuState {
  editor: LexicalEditor;
  /** Text typed after the slash. */
  query: string;
  /** Items that match the query, in menu order. */
  items: readonly SlashMenuItem[];
  /** The same items by kind, with localized labels. */
  groups: readonly SlashMenuGroup[];
  /** Items chosen earlier on this page, newest first. */
  recent: readonly SlashMenuItem[];
  /** Highlighted item. */
  active?: SlashMenuItem;
  /** Replaces the slash text with this item. */
  select: (id: string) => void;
  /** Closes the menu and leaves the text. */
  close: () => void;
}

const SlashMenuContext = createContext<SlashMenuState | null>(null);

export function SlashMenuProvider({
  controller,
  snapshot,
  source,
  children,
}: {
  controller: TriggerMenuController;
  snapshot: TriggerMenuSnapshot;
  source: readonly SlashItem[];
  children: ReactNode;
}) {
  const messages = useEditorMessages();
  // Choosing an item closes the menu, so this cannot change while it is open.
  const { recentBlocks } = useContext(OverlayContext);
  const [recentIds] = useState(() => {
    const chosen = recentSlashItems();
    return chosen.length > 0 ? chosen : recentBlocks;
  });
  const { items: found, option, match } = snapshot;
  const items = useMemo(() => {
    const ids = new Set(found.map(({ id }) => id));
    return source.filter(({ id }) => ids.has(id)).map(slashMenuItem);
  }, [found, source]);
  const groups = useMemo(
    () => groupSlashMenu(items, messages),
    [items, messages]
  );
  const optionId = option?.itemId;
  const state = useMemo<SlashMenuState>(() => {
    const byId = (id?: string) => items.find((item) => item.id === id);
    return {
      editor: controller.editor,
      query: match.query,
      items,
      groups,
      recent: recentIds.flatMap((id) => byId(id) ?? []),
      active: byId(optionId) ?? items[0],
      select: (id) => controller.select(found.find((item) => item.id === id)),
      close: () => controller.close(true),
    };
  }, [controller, match.query, items, groups, recentIds, optionId, found]);
  return (
    <SlashMenuContext.Provider value={state}>
      <MenuSurfaceProvider
        controller={controller}
        activeOption={option?.elementId}
        select={state.select}
        label={messages.commands.insertBlock}
      >
        {children}
      </MenuSurfaceProvider>
    </SlashMenuContext.Provider>
  );
}

/** Items, query and actions of the open slash menu. */
export function useSlashMenu(): SlashMenuState {
  const state = useContext(SlashMenuContext);
  if (!state)
    throw new Error('useSlashMenu must run inside the slashMenu element.');
  return state;
}
