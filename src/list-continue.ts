import { $isListNode, type ListNode } from '@lexical/list';
import {
  $findMatchingParent,
  $getSelection,
  $isRangeSelection,
  $isRootOrShadowRoot,
  type LexicalNode,
} from 'lexical';
import { $numberAfter } from './list-numbering.ts';
import {
  $getListNumbering,
  $numberedListOf,
} from './list-numbering-commands.ts';
import { $setListNumbering } from './list-numbering-set.ts';

/** What is left of a split list counts on, also when entries come in above. */
export function $countOn(rest: LexicalNode | null, number?: number): void {
  if (!$isListNode(rest) || rest.getListType() !== 'number') return;
  if (number !== undefined) rest.setStart(number);
  const before = $numberAfter(rest);
  // An empty first part is on its way out.
  if (before?.list.getTextContent().trim()) {
    rest.setStart(before.number);
    $setListNumbering(rest, { continued: true });
  }
}

/** Runs an insertion that can cut the list around the caret in two. */
export function $countOnAfter($insert: () => LexicalNode): void {
  const selection = $getSelection();
  const list = $isRangeSelection(selection)
    ? $findMatchingParent(
        selection.focus.getNode(),
        (node): node is ListNode =>
          $isListNode(node) && $isRootOrShadowRoot(node.getParent())
      )
    : null;
  const next = list?.getNextSibling() ?? null;
  const node = $insert();
  const rest = node.getNextSibling();
  if (list?.isAttached() && rest && !rest.is(next) && !rest.is(list))
    $countOn(rest);
}

/** `3. ` typed below a list of two goes on with that list. */
export function $countOnFromTyped(): void {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const list = $numberedListOf(selection.anchor.getNode());
  if (!list || $getListNumbering(list).continued) return;
  if ($numberAfter(list)?.number === list.getStart())
    $setListNumbering(list, { continued: true });
}
