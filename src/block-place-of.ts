import { $isElementNode, type LexicalNode } from 'lexical';
import { $isBlankItem } from './block-blank.ts';
import {
  $dataOf,
  $isDefinedContainer,
  $isDefinedNode,
  definitionOf,
} from './block-node.ts';
import { type ItemPlace, noPlace, ownerOf } from './block-owner.ts';

/** What `index` and `count` of a view are. Readers do not count blank items. */
export function $placeOf(
  node: LexicalNode | null,
  forReaders = false
): ItemPlace {
  const counts = (item: LexicalNode) => !forReaders || !$isBlankItem(item);
  const definition = definitionOf(node);
  if (!node || !definition) return noPlace;
  if (definition.item && $isElementNode(node)) {
    const items = node.getChildren().filter(counts);
    const itemsData = items.map((item) =>
      $isDefinedNode(item) ? { ...$dataOf(item) } : {}
    );
    return { ...noPlace, count: items.length, itemsData };
  }
  const parent = ownerOf(definition) ? node.getParent() : null;
  if (definitionOf(parent)?.item !== definition || !$isDefinedContainer(parent))
    return noPlace;
  const items = parent.getChildren().filter(counts);
  return {
    ...noPlace,
    index: Math.max(
      0,
      items.findIndex((item) => item.is(node))
    ),
    count: items.length,
    parentData: { ...$dataOf(parent) },
  };
}
