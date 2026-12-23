import {
  $createListItemNode,
  $isListItemNode,
  $isListNode,
  type ListItemNode,
  type ListNode,
  type ListType,
} from '@lexical/list';
import { $copyNode, type LexicalNode } from 'lexical';
import { $isNestingItem, $nestingItems } from './block-tree.ts';

export function listOf(item: ListItemNode): ListNode {
  const list = item.getParentOrThrow();
  if (!$isListNode(list)) throw new Error('A list item outside a list');
  return list;
}

/** An empty list like `list`. */
export function $emptyListLike(list: ListNode, type?: ListType): ListNode {
  const copy = $copyNode(list).setStart(1);
  return type ? copy.setListType(type) : copy;
}

/** `moved` go on in a list of their own that keeps counting. */
function $continueList(list: ListNode, moved: LexicalNode[]): ListNode {
  const rest = $copyNode(list);
  const first = moved.find((node) => !$isNestingItem(node));
  if (list.getListType() === 'number' && $isListItemNode(first))
    rest.setStart(first.getValue());
  return rest.append(...moved);
}

/**
 * Ends a list right after `item`, at every level the item is nested in.
 * Returns the outer list that ends there and the lists that follow it.
 */
export function $cutListAfter(item: ListItemNode): {
  head: ListNode;
  tails: ListNode[];
} {
  const tails: ListNode[] = [];
  let list = listOf(item);
  let moved = item.getNextSiblings();
  for (;;) {
    if (moved.length > 0) tails.push($continueList(list, moved));
    const outer = list.getParent();
    if (!$isListItemNode(outer)) return { head: list, tails };
    moved = outer.getNextSiblings();
    list = listOf(outer);
  }
}

/** `rest` was cut off `list`, and so were the lists nested where the cut is. */
function $countOn(list: LexicalNode | null, rest: LexicalNode | null): void {
  if (!$isListNode(list) || !$isListNode(rest)) return;
  if (list.getListType() !== rest.getListType()) return;
  const items = list.getChildren().filter((item) => !$isNestingItem(item));
  rest.setStart(list.getStart() + items.length);
  const [inner, after] = [list.getLastChild(), rest.getFirstChild()];
  if ($isListItemNode(inner) && $isListItemNode(after))
    $countOn(inner.getFirstChild(), after.getFirstChild());
}

/** Runs `insert` for `node`, which can cut the list around `place` in two. */
export function $insertInList(
  place: LexicalNode,
  node: LexicalNode | undefined,
  insert: () => void
): void {
  const list = place.getParents().findLast($isListNode);
  const next = list?.getNextSibling();
  insert();
  const rest = node?.getNextSibling() ?? null;
  // Nothing before the cut: the list itself follows and keeps its numbers.
  if (!list?.isAttached() || rest?.is(next) || rest?.is(list)) return;
  $countOn(list, rest);
}

/** Puts nodes after `node`, in order. */
export function $insertAllAfter(node: LexicalNode, next: LexicalNode[]): void {
  let last = node;
  for (const entry of next) {
    last.insertAfter(entry, false);
    last = entry;
  }
}

/** Removes a list that lost its last item, and what only held that list. */
export function $removeEmptyList(list: ListNode): void {
  if (!list.isAttached() || !list.isEmpty()) return;
  const outer = list.getParent();
  list.remove(true);
  if (!$isListItemNode(outer) || !outer.isEmpty()) return;
  const parent = listOf(outer);
  outer.remove(true);
  $removeEmptyList(parent);
}

/**
 * Takes an item out of its list and puts `block` there instead. What was
 * nested under the item moves up one level and follows the block.
 */
export function $replaceItem(item: ListItemNode, block: LexicalNode): void {
  const nested = $nestingItems(item);
  const { head, tails } = $cutListAfter(nested.at(-1) ?? item);
  head.insertAfter(block, false);
  const children = nested.flatMap((outer) => outer.getChildren());
  $insertAllAfter(block, [...children, ...tails]);
  const lists = [...nested.map(listOf), listOf(item)];
  for (const outer of nested) outer.remove(true);
  item.remove(true);
  lists.forEach($removeEmptyList);
}

/** Gives one item, with what is nested under it, a list of another type. */
export function $changeItemType(item: ListItemNode, type: ListType): void {
  const list = listOf(item);
  if (list.getListType() === type) return;
  const run = [item, ...$nestingItems(item)];
  const rest = run[run.length - 1].getNextSiblings();
  const changed = $emptyListLike(list, type);
  const parts = rest.length ? [changed, $continueList(list, rest)] : [changed];
  changed.append(...run);
  const outer = list.getParent();
  if ($isListItemNode(outer)) {
    // Each nested list sits in an item of its own.
    $insertAllAfter(
      outer,
      parts.map((part) => $createListItemNode().append(part))
    );
  } else $insertAllAfter(list, parts);
  $removeEmptyList(list);
}
