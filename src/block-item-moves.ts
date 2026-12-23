import { $isHeadingNode, type HeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $isElementNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import { $emptyBlock } from './block-items.ts';
import { $dataOf, $isDefinedNode, definitionOf } from './block-node.ts';

/** The title line of a block that has one. */
export function $titleOf(frame: LexicalNode | null): HeadingNode | null {
  if (!definitionOf(frame)?.title || !$isElementNode(frame)) return null;
  const first = frame.getFirstChild();
  return $isHeadingNode(first) ? first : null;
}

/** Splits the block with items at an empty one and goes on writing there. */
export function $leaveItems(item: ElementNode): void {
  const block = item.getParent();
  if (!block) return;
  const line = $createParagraphNode();
  const rest = item.getNextSiblings();
  block.insertAfter(line);
  const definition = definitionOf(block);
  if (rest.length > 0 && definition && $isDefinedNode(block)) {
    const tail = $emptyBlock(definition, $dataOf(block));
    line.insertAfter(tail);
    tail.append(...rest);
  }
  item.remove();
  line.select();
}
