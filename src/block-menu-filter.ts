import {
  type BlockAction,
  type BlockActionSection,
  type BlockMenuEntry,
  isActionMenu,
} from './block-menu-model.ts';
import { searchText } from './search-text.ts';

/** Every action that matches all words of the query, by group. */
export function searchBlockMenu(
  menu: BlockMenuEntry[][],
  query: string
): BlockActionSection[] {
  const words = searchText(query.trim()).split(/\s+/);
  const matches = ({ terms }: BlockAction) =>
    words.every((word) => terms.includes(word));
  const entries = menu.flat();
  const own = entries.filter(
    (entry): entry is BlockAction => !isActionMenu(entry)
  );
  const nested = entries.filter(isActionMenu).flatMap(({ label, sections }) => [
    // Lines inside a submenu say nothing here, and would repeat its name.
    {
      label,
      actions: sections.flatMap((section) =>
        section.label ? [] : section.actions.filter(matches)
      ),
    },
    ...sections.flatMap((section) =>
      section.label
        ? { label: section.label, actions: section.actions.filter(matches) }
        : []
    ),
  ]);
  return [{ actions: own.filter(matches) }, ...nested].filter(
    ({ actions }) => actions.length > 0
  );
}
