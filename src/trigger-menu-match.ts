import { $isCodeNode } from '@lexical/code';
import { $isLinkNode } from '@lexical/link';
import {
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  type NodeKey,
  type RangeSelection,
  type TextNode,
} from 'lexical';
import type { MenuSessionRule } from './menu-session-rules.ts';
import type { SuggestionMenuDefinition } from './trigger-menu-types.ts';
import { isSentenceSign, signsOf } from './trigger-signs.ts';

export interface TriggerMenuMatch {
  menu: MenuSessionRule;
  query: string;
  text: string;
  startKey: NodeKey;
  startOffset: number;
  endKey: NodeKey;
  endOffset: number;
  /** The line has other text too, so only typing opens the menu. */
  isInText?: boolean;
}

/** Where `sign` starts a menu in the text before the caret. */
function matchSign(text: string, sign: string, menu: SuggestionMenuDefinition) {
  const start = text.lastIndexOf(sign);
  if (start < 0) return null;
  const query = text.slice(start + sign.length);
  if (/\r|\n/u.test(query) || (!menu.allowSpaces && /\s/u.test(query)))
    return null;
  const before = text.slice(0, start);
  if (menu.startOfLine && before && !before.endsWith('\n')) return null;
  const prefix = Array.from(before).at(-1) ?? '';
  if (!prefix) return { query, start };
  if (isSentenceSign(sign)) return /\s/u.test(prefix) ? { query, start } : null;
  const allowed = menu.allowedPrefixes;
  return allowed === null ||
    (allowed ? allowed.includes(prefix) : /[\s(]/u.test(prefix))
    ? { query, start }
    : null;
}

/** Literal matching, nearest trigger first, then longest trigger, then declaration order. */
export function matchTriggerText(
  text: string,
  menus: readonly SuggestionMenuDefinition[]
) {
  const candidates = menus.flatMap((menu, order) => {
    if (menu.disabled || !menu.trigger || /\s/u.test(menu.trigger)) return [];
    return signsOf(menu.trigger).flatMap((sign, variant) => {
      const match = matchSign(text, sign, menu);
      return match ? [{ menu, ...match, order, variant }] : [];
    });
  });
  return (
    candidates.sort(
      (a, b) =>
        b.start + b.menu.trigger.length - (a.start + a.menu.trigger.length) ||
        b.menu.trigger.length - a.menu.trigger.length ||
        // A menu for `、` itself comes before one that takes it for `/`.
        Math.min(a.variant, 1) - Math.min(b.variant, 1) ||
        a.order - b.order
    )[0] ?? null
  );
}

/** Reads one block up to a collapsed caret, including adjacent formatted text nodes. */
export function $readTriggerMenuMatch(
  menus: readonly SuggestionMenuDefinition[]
): TriggerMenuMatch | null {
  const selection = $getSelection();
  if (
    !$isRangeSelection(selection) ||
    !selection.isCollapsed() ||
    selection.hasFormat('code')
  )
    return null;
  const anchor = selection.anchor.getNode();
  if (!$isTextNode(anchor) || !anchor.isSimpleText()) return null;
  const parents = anchor.getParents();
  if (parents.some((node) => $isCodeNode(node) || $isLinkNode(node)))
    return null;
  const block = parents.find(
    (node) => $isElementNode(node) && !node.isInline()
  );
  if (!$isElementNode(block)) return null;
  const prefix = selection.clone();
  prefix.anchor.set(block.getKey(), 0, 'element');
  const text = prefix.getTextContent();
  const match = matchTriggerText(text, menus);
  if (!match) return null;
  const start = $matchStart(prefix, anchor, text.length - match.start);
  return start
    ? {
        menu: match.menu,
        query: match.query,
        text: text.slice(match.start),
        ...start,
        endKey: anchor.getKey(),
        endOffset: selection.anchor.offset,
      }
    : null;
}

function $matchStart(prefix: RangeSelection, anchor: TextNode, length: number) {
  const nodes = prefix.getNodes();
  let remaining = length;
  for (const node of nodes.reverse()) {
    if ($isElementNode(node)) continue;
    if (
      !$isTextNode(node) ||
      node
        .getParents()
        .some((parent) => $isLinkNode(parent) || $isCodeNode(parent))
    )
      return null;
    const end = node.is(anchor)
      ? prefix.focus.offset
      : node.getTextContentSize();
    if (!node.isSimpleText()) return null;
    if (remaining <= end)
      return { startKey: node.getKey(), startOffset: end - remaining };
    remaining -= end;
  }
  return null;
}

export function sameTriggerMatch(
  a: TriggerMenuMatch | null,
  b: TriggerMenuMatch | null
): boolean {
  return (
    a === b ||
    Boolean(
      a &&
        b &&
        a.menu === b.menu &&
        a.startKey === b.startKey &&
        a.startOffset === b.startOffset &&
        a.endKey === b.endKey &&
        a.endOffset === b.endOffset &&
        a.text === b.text
    )
  );
}
