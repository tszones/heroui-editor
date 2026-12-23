import { $getSelection, $isRangeSelection } from 'lexical';
import { type ReactNode, useMemo, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  type EmojiGroupId,
  type EmojiItem,
  emojiIn,
  searchEmoji,
} from './emoji-data.ts';
import { useEmojiNames } from './emoji-names.ts';
import {
  SuggestionSession,
  type TriggerMenuState,
} from './suggestion-session.tsx';

export type { EmojiItem } from './emoji-data.ts';

export interface EmojiGroup {
  id: EmojiGroupId | 'recent';
  label: string;
  items: readonly EmojiItem[];
}

export interface EmojiMenuState extends TriggerMenuState<EmojiItem> {
  /** Everything by kind, with the ones used last on top. One group for a search. */
  groups: readonly EmojiGroup[];
}

const RECENT = 8;
let recent: readonly string[] = [];

/** Shared by the editors on a page and forgotten on reload. */
function $insertEmoji({ id }: EmojiItem) {
  recent = [id, ...recent.filter((item) => item !== id)].slice(0, RECENT);
  const selection = $getSelection();
  if ($isRangeSelection(selection)) selection.insertText(id);
}

const order: readonly EmojiGroupId[] = [
  'people',
  'nature',
  'food',
  'activity',
  'objects',
  'symbols',
];

function useEmojiGroups(query: string, items: readonly EmojiItem[]) {
  const { emoji: labels } = useEditorMessages();
  // Choosing closes the menu, so this cannot change while it is open.
  const [last] = useState(recent);
  if (query) return [{ id: 'recent' as const, label: labels.results, items }];
  const used = last.flatMap((id) => items.find((item) => item.id === id) ?? []);
  return [
    { id: 'recent' as const, label: labels.recent, items: used },
    ...order.map((id) => ({
      id,
      label: labels[id],
      items: items.filter(({ group }) => group === id),
    })),
  ].filter((group) => group.items.length > 0);
}

function Groups({
  menu,
  children,
}: {
  menu: TriggerMenuState<EmojiItem>;
  children: (menu: EmojiMenuState) => ReactNode;
}) {
  const groups = useEmojiGroups(menu.query, menu.items);
  return children({ ...menu, groups });
}

const nameOf = ({ name }: EmojiItem) => name;

/** Opens while somebody types `:` and a name. Place it inside `Editor`. */
export function EmojiMenu({
  items: own,
  children,
}: {
  /**
   * Your own set.
   * @default about 115 common emoji
   */
  items?: readonly EmojiItem[];
  children: (menu: EmojiMenuState) => ReactNode;
}) {
  const { emoji } = useEditorMessages();
  const { names, ask } = useEmojiNames();
  const items = useMemo(() => own ?? emojiIn(names), [own, names]);
  return (
    <SuggestionSession
      trigger=":"
      search={(query) => {
        if (!own) ask();
        return searchEmoji(items, query);
      }}
      titleOf={nameOf}
      $insert={$insertEmoji}
      ariaLabel={emoji.label}
    >
      {(menu) => <Groups menu={menu}>{children}</Groups>}
    </SuggestionSession>
  );
}
