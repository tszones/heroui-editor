import {
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
} from 'lexical';
import { $isBlockContainer } from './block-tree.ts';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { filterSlashItems, type SlashItem } from './slash-menu-items.ts';
import type { TriggerMenuMatch } from './trigger-menu-match.ts';

/** A `/` that starts a paragraph, with the caret at the end of a short text. */
export function $readSlashMatch(
  menu: MenuSessionRule
): TriggerMenuMatch | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
  const anchor = selection.anchor.getNode();
  if (!$isTextNode(anchor)) return null;
  const block = anchor.getParent();
  if (!$isParagraphNode(block) || !$isBlockContainer(block.getParent()))
    return null;
  const text = block.getTextContent();
  if (text.length > 24 || !text.startsWith('/')) return null;
  if (selection.anchor.offset !== text.length) return null;
  return {
    menu,
    query: text.slice(1),
    text,
    startKey: anchor.getKey(),
    startOffset: 0,
    endKey: anchor.getKey(),
    endOffset: selection.anchor.offset,
  };
}

export function slashMenuRule(
  items: readonly SlashItem[],
  run: (item: SlashItem) => void,
  ariaLabel: string
): MenuSessionRule {
  return {
    trigger: '/',
    kind: 'slash',
    ariaLabel,
    hideWhenEmpty: true,
    $match: $readSlashMatch,
    // Slash insertion clears the paragraph and restores an element selection itself.
    $select: (_match, item, editor) => item.command(editor),
    items: ({ query }) =>
      filterSlashItems(query, items).map((item) => ({
        id: item.id,
        title: item.label,
        command: () => run(item),
      })),
  };
}
