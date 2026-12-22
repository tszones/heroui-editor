import { $isElementNode, type LexicalNode } from 'lexical';
import { $dataOf, $isDefinedContainer, definitionOf } from './block-node.ts';
import { type ItemPlace, noPlace, ownerOf } from './block-owner.ts';

/** What `index` and `count` of a view are. */
export function $placeOf(node: LexicalNode | null): ItemPlace {
  const definition = definitionOf(node);
  if (!node || !definition) return noPlace;
  if (definition.item && $isElementNode(node))
    return { ...noPlace, count: node.getChildrenSize() };
  const parent = ownerOf(definition) ? node.getParent() : null;
  if (definitionOf(parent)?.item !== definition || !$isDefinedContainer(parent))
    return noPlace;
  return {
    index: node.getIndexWithinParent(),
    count: parent.getChildrenSize(),
    parentData: { ...$dataOf(parent) },
  };
}
