import { ImagePlus, type LucideIcon, Plus, Table2 } from 'lucide-react';
import type {
  BlockAction,
  BlockActionMenu,
  BlockMenuOptions,
} from './block-menu-model.ts';
import { menuBlockSpecs } from './block-registry.ts';
import { defaultEditorMessages } from './editor-messages.tsx';
import { formatMessage } from './message-format.ts';
import { searchText } from './search-text.ts';

const english = defaultEditorMessages;

/** One entry with the words that find it. */
export function menuAction(
  id: string,
  label: string,
  icon: LucideIcon,
  names: string[],
  more: Partial<BlockAction> = {}
): BlockAction {
  const terms = searchText([label, ...names].join(' '));
  return { id, label, icon, terms, ...more };
}

/** "Insert below", with the blocks from `extensions`. */
export function insertBelow(options: BlockMenuOptions): BlockActionMenu {
  const { messages, supports, image } = options;
  const { writing, blocks } = messages;
  const insert = (id: string, label: string, icon: LucideIcon, name: string) =>
    menuAction(
      `insert:${id}`,
      label,
      icon,
      [writing.insertBelow, english.writing.insertBelow, name, id],
      { name: formatMessage(writing.insertBlockBelow, { block: label }) }
    );
  const actions = menuBlockSpecs
    .filter(({ id }) => supports(id))
    .map(({ id, label, icon }) => insert(id, blocks[id] ?? label, icon, label));
  for (const { id, label, icon, offMenu, terms } of options.own ?? [])
    if (!offMenu)
      actions.push(insert(id, blocks[id] ?? label, icon, terms.join(' ')));
  actions.push(insert('table', writing.table, Table2, 'Table'));
  if (image) actions.push(insert('image', writing.image, ImagePlus, 'Image'));
  return {
    id: 'insert',
    label: writing.insertBelow,
    icon: Plus,
    sections: [{ actions }],
  };
}
