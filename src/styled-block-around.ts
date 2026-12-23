import { $isListNode } from '@lexical/list';
import {
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  type LexicalNode,
} from 'lexical';
import { $styledBlockOf } from './block-style-node.ts';
import { $codeHost } from './code-group-node.ts';

/**
 * The closest styled block around a node. A nested list belongs to its parent
 * list, and grouped code to its group.
 */
export function $closestStyledBlock(node: LexicalNode): LexicalNode | null {
  let block: LexicalNode | null = node;
  while (block && !$styledBlockOf(block)) block = block.getParent();
  while ($isListNode(block)) {
    const outer: LexicalNode | null | undefined = block
      .getParent()
      ?.getParent();
    if (!outer || !$isListNode(outer) || !$styledBlockOf(outer)) break;
    block = outer;
  }
  return block && $codeHost(block);
}

/** The styled block that holds the caret or the selected node. */
export function $selectedStyledBlock(): LexicalNode | null {
  const selection = $getSelection();
  if ($isNodeSelection(selection)) {
    const [node] = selection.getNodes();
    return node ? $closestStyledBlock(node) : null;
  }
  if (!$isRangeSelection(selection)) return null;
  const block = $closestStyledBlock(selection.anchor.getNode());
  if (!block || selection.isCollapsed()) return block;
  return $closestStyledBlock(selection.focus.getNode())?.is(block)
    ? block
    : null;
}
