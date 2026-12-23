import {
  $createRangeSelection,
  $getNodeByKey,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
} from 'lexical';
import { $isBlockContainer } from './block-tree.ts';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { filterSlashItems, type SlashItem } from './slash-menu-items.ts';
import type { TriggerMenuMatch } from './trigger-menu-match.ts';
import { signsOf } from './trigger-signs.ts';

export const LONGEST_TEXT = 24;

/**
 * Where the typed part begins. `/` starts the paragraph. `、` may also follow a
 * space, which Chinese sentences do not have in front of it.
 */
function startOf(text: string): number {
  if (text.startsWith('/')) return 0;
  const [sign] = signsOf('/')
    .slice(1)
    .map((char) => text.lastIndexOf(char))
    .filter((at) => at === 0 || /\s/u.test(text[at - 1] ?? ''))
    .sort((a, b) => b - a);
  return sign ?? -1;
}

/** What opens the menu, with the caret at the end of a short text. */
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
  const text = anchor.getTextContent();
  if (selection.anchor.offset !== text.length || anchor.getNextSibling())
    return null;
  const start = startOf(text);
  if (start < 0 || text.length - start > LONGEST_TEXT) return null;
  // At the start of a node is not yet at the start of the line.
  if (start === 0 && anchor.getPreviousSibling()) return null;
  return {
    menu,
    query: text.slice(start + 1),
    text: text.slice(start),
    startKey: anchor.getKey(),
    startOffset: start,
    endKey: anchor.getKey(),
    endOffset: text.length,
  };
}

/**
 * Takes the typed part away. A line that holds nothing else is cleared, with a
 * fresh selection on the block: the old one points into a removed text node,
 * and `$setBlocksType` reads it.
 */
function $removeTyped({ startKey, startOffset }: TriggerMenuMatch): void {
  const node = $getNodeByKey(startKey);
  if (!$isTextNode(node)) return;
  const before = node.getTextContent().slice(0, startOffset);
  if (before.trim() || node.getPreviousSibling()) {
    node.setTextContent(before);
    node.selectEnd();
    return;
  }
  const block = node.getParentOrThrow();
  block.clear();
  const next = $createRangeSelection();
  next.anchor.set(block.getKey(), 0, 'element');
  next.focus.set(block.getKey(), 0, 'element');
  $setSelection(next);
}

export const menuItems = (
  query: string,
  items: readonly SlashItem[],
  run: (item: SlashItem) => void
) =>
  filterSlashItems(query, items).map((item) => ({
    id: item.id,
    title: item.label,
    command: () => run(item),
  }));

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
    $select: (match, item, editor) => {
      $removeTyped(match);
      item.command(editor);
    },
    items: ({ query }) => menuItems(query, items, run),
  };
}
