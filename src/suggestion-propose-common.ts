import { $isListItemNode } from '@lexical/list';
import {
  $createTextNode,
  $isRootNode,
  $isTextNode,
  type ElementNode,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { $cutListAfter, $insertAllAfter } from './block-lists.ts';
import { $nestingItems } from './block-tree.ts';
import { $leavesOf, $wrapTextParts } from './selection-text.ts';
import {
  $createSuggestionMarkNode,
  $isSuggestionBlockNode,
  $isSuggestionMarkNode,
  type SuggestionBlockNode,
  type SuggestionMarkNode,
} from './suggestion-nodes.tsx';
import { $topLevelAncestor } from './suggestion-targets.ts';
import type { SuggestionChange, SuggestionScope } from './suggestion-types.ts';

export function wrapDelete(
  parts: LexicalNode[],
  id: string,
  change: SuggestionChange,
  scope: SuggestionScope
): SuggestionMarkNode[] {
  return $wrapTextParts(parts, () =>
    $createSuggestionMarkNode({ id, change, scope, role: 'delete' })
  );
}

export function insertMark(
  id: string,
  change: SuggestionChange,
  scope: SuggestionScope,
  text: string,
  source?: TextNode
): SuggestionMarkNode {
  const mark = $createSuggestionMarkNode({ id, change, scope, role: 'insert' });
  const node = $createTextNode(text);
  if (source) {
    node.setFormat(source.getFormat());
    node.setStyle(source.getStyle());
  }
  mark.append(node);
  return mark;
}

function ancestorSuggestionMark(node: LexicalNode): SuggestionMarkNode | null {
  let current: LexicalNode | null = node;
  while (current && !$isRootNode(current)) {
    if ($isSuggestionMarkNode(current)) return current;
    current = current.getParent();
  }
  return null;
}

function insertBoundary(
  node: LexicalNode,
  after: boolean,
  mark: SuggestionMarkNode
) {
  const anchor = ancestorSuggestionMark(node) ?? node;
  if (after) anchor.insertAfter(mark);
  else anchor.insertBefore(mark);
}

export function $insertAfterTextEnd(
  block: ElementNode,
  end: number,
  mark: SuggestionMarkNode
) {
  const leaves = $leavesOf(block);
  const leaf = leaves.find((entry) => end <= entry.end) ?? leaves.at(-1);
  if (!leaf) return;
  const { node, start } = leaf;
  if (end <= start) return insertBoundary(node, false, mark);
  const isInside = $isTextNode(node) && end < leaf.end;
  const before = isInside ? node.splitText(end - start)[0] : node;
  insertBoundary(before, true, mark);
}

export function wrapBlockDelete(
  block: ElementNode,
  id: string,
  change: SuggestionChange
): SuggestionMarkNode | null {
  const children = block.getChildren();
  if (children.length === 0) return null;
  const mark = $createSuggestionMarkNode({
    id,
    change,
    scope: 'block',
    role: 'delete',
  });
  block.append(mark);
  mark.append(...children);
  return mark;
}

/** Puts a pending block below `target`, also in the middle of its list. */
export function $insertPending(
  target: ElementNode,
  node: SuggestionBlockNode
): void {
  let anchor = $topLevelAncestor(target);
  if ($isListItemNode(target)) {
    const { head, tails } = $cutListAfter(
      $nestingItems(target).at(-1) ?? target
    );
    // The editor joins the parts again once the suggestion is decided on.
    $insertAllAfter(head, tails);
    anchor = head;
  }
  // New words come right after the old ones, before other new blocks.
  if (node.getChange() === 'replace') anchor.insertAfter(node);
  else insertBlockAfter(anchor, node);
}

function insertBlockAfter(anchor: LexicalNode, node: LexicalNode) {
  let cursor = anchor;
  while (
    cursor.getNextSibling() &&
    $isSuggestionBlockNode(cursor.getNextSibling())
  ) {
    const next = cursor.getNextSibling();
    if (!next) break;
    cursor = next;
  }
  cursor.insertAfter(node);
}
