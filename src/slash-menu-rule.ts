import { $isCodeNode } from '@lexical/code';
import {
  $createRangeSelection,
  $getSelection,
  $isLineBreakNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  type TextNode,
} from 'lexical';
import { $selectedCaption } from './image-caption-selected.ts';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { filterSlashItems, type SlashItem } from './slash-menu-items.ts';
import { $offeredIn } from './slash-place.ts';
import { $textLine } from './text-line.ts';
import type { TriggerMenuMatch } from './trigger-menu-match.ts';
import { signsOf } from './trigger-signs.ts';

const LONGEST_TEXT = 24;
const signs = signsOf('/');

/** A new line, or a space in front. Not in `and/or`, a date or an address. */
function $opensAt(node: TextNode, at: number): boolean {
  if (at > 0) return /\s/u.test(node.getTextContent()[at - 1] ?? '');
  const previous = node.getPreviousSibling();
  return (
    !previous ||
    $isLineBreakNode(previous) ||
    ($isTextNode(previous) && /\s$/u.test(previous.getTextContent()))
  );
}

/** The nearest `/` or `、` before the caret that can open the menu. */
function $startIn(node: TextNode, text: string): number {
  const first = Math.max(0, text.length - LONGEST_TEXT);
  for (let at = text.length - 1; at >= first; at -= 1)
    if (signs.includes(text[at] ?? '') && $opensAt(node, at)) return at;
  return -1;
}

/** What opens the menu: `/` and a few letters, with the caret behind them. */
export function $readSlashMatch(
  menu: MenuSessionRule,
  items: readonly SlashItem[] = []
): TriggerMenuMatch | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
  const anchor = selection.anchor.getNode();
  if (
    !$isTextNode(anchor) ||
    !anchor.isSimpleText() ||
    anchor.hasFormat('code')
  )
    return null;
  const line = $textLine(anchor);
  // In a link the text has another parent.
  if (!line?.is(anchor.getParent()) || $isCodeNode(line)) return null;
  const { offset } = selection.anchor;
  const content = anchor.getTextContent().slice(0, offset);
  const start = $startIn(anchor, content);
  if (start < 0 || $selectedCaption(selection)) return null;
  const text = content.slice(start);
  const query = text.slice(1);
  const isInText = line.getTextContent().trim() !== text.trim();
  // `this / that`, and a sentence that goes on after `/word`.
  if (isInText && /^\s|\s$/u.test(query) && !continues(query, items))
    return null;
  return {
    menu,
    query,
    text,
    isInText,
    startKey: anchor.getKey(),
    startOffset: start,
    endKey: anchor.getKey(),
    endOffset: offset,
  };
}

/** `/two ` can still become `/two columns`. */
const continues = (query: string, items: readonly SlashItem[]) =>
  !/^\s/u.test(query) &&
  filterSlashItems(query, items, { keepSpace: true }).length > 0;

/**
 * Takes the typed part away. An empty line gets a fresh selection: the old one
 * points into a removed text node, and `$setBlocksType` reads it.
 */
function $removeTyped(match: TriggerMenuMatch): void {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const line = $textLine(selection.anchor.getNode());
  selection.anchor.set(match.startKey, match.startOffset, 'text');
  selection.focus.set(match.endKey, match.endOffset, 'text');
  selection.removeText();
  if (!line?.isAttached() || line.getTextContent().trim()) return;
  if (!line.getChildren().every($isTextNode)) return;
  line.clear();
  const next = $createRangeSelection();
  next.anchor.set(line.getKey(), 0, 'element');
  next.focus.set(line.getKey(), 0, 'element');
  $setSelection(next);
}

/** What the line at the caret can take. */
function $itemsHere(items: readonly SlashItem[]): readonly SlashItem[] {
  const selection = $getSelection();
  const line =
    $isRangeSelection(selection) && $textLine(selection.anchor.getNode());
  return line ? items.filter($offeredIn(line)) : items;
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
    $match: (menu) => $readSlashMatch(menu, items),
    $select: (match, item, editor) => {
      $removeTyped(match);
      item.command(editor);
    },
    items: ({ query, editor }) =>
      filterSlashItems(
        query,
        editor.getEditorState().read(() => $itemsHere(items), { editor })
      ).map((item) => ({
        id: item.id,
        title: item.label,
        command: () => run(item),
      })),
  };
}
