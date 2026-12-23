import { $isCodeNode } from '@lexical/code';
import {
  $isElementNode,
  $isTextNode,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { $nestingItems, type BlockNode } from './block-tree.ts';

function $collectText(node: LexicalNode, found: TextNode[]): void {
  // Code takes its colors from the syntax.
  if ($isCodeNode(node)) return;
  if ($isTextNode(node)) found.push(node);
  else if ($isElementNode(node))
    for (const child of node.getChildren()) $collectText(child, found);
}

/** Text a block color applies to, including what is nested under an item. */
export function $paintableText(blocks: BlockNode[]): TextNode[] {
  const found: TextNode[] = [];
  for (const block of blocks)
    for (const node of [block, ...$nestingItems(block)])
      $collectText(node, found);
  return found;
}
