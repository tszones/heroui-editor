import type { LexicalNode, PointType } from 'lexical';

/** A range that ends at the very start of a block does not include that block. */
export function $endsBefore(point: PointType, block: LexicalNode): boolean {
  if (point.offset !== 0) return false;
  let node: LexicalNode = point.getNode();
  while (!node.is(block)) {
    if (node.getPreviousSibling()) return false;
    const parent = node.getParent();
    if (!parent) return false;
    node = parent;
  }
  return true;
}
