import {
  $getSlot,
  $isElementNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import type { ImageNode } from './image-node.tsx';

export const captionSlot = 'caption';

/** False for an image node the host supplies: it has its own fields. */
export function $isImageNode(
  node: LexicalNode | null | undefined
): node is ImageNode {
  return node?.getType() === 'image' && 'setImage' in node;
}

export function $getCaption(node: LexicalNode): ElementNode | null {
  const caption = $isImageNode(node) ? $getSlot(node, captionSlot) : null;
  return $isElementNode(caption) ? caption : null;
}
