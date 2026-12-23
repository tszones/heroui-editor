import {
  $isElementNode,
  $isLineBreakNode,
  $isTabNode,
  $isTextNode,
  type LexicalNode,
} from 'lexical';
import { safely } from './block-data.ts';
import { $dataOf, $isDefinedNode, definitionOf } from './block-node.ts';
import { ownerOf } from './block-owner.ts';
import type { BlockDefinition } from './define-block.ts';

/**
 * Whether a block without text still shows something. A picture in a list of
 * pictures says so with its fields. A block that is neither a list nor an item,
 * such as a chart, always counts: somebody put it there.
 */
export function showsFields(definition: BlockDefinition, data: object) {
  if (!definition.item && !ownerOf(definition)) return true;
  const { isBlank } = definition;
  if (isBlank) return !safely(definition, () => isBlank(data), false);
  const own = Object.entries(definition.data);
  return own.some(([name, start]) => {
    const value = (data as Record<string, unknown>)[name];
    return JSON.stringify(value) !== JSON.stringify(start);
  });
}

function $hasContent(node: LexicalNode): boolean {
  if ($isElementNode(node)) {
    if (node.getChildren().some($hasContent)) return true;
    const definition = $isDefinedNode(node) && definitionOf(node);
    return !!definition && showsFields(definition, $dataOf(node));
  }
  if ($isLineBreakNode(node) || $isTabNode(node)) return false;
  return !$isTextNode(node) || node.getTextContent().trim() !== '';
}

/** An item nobody has written yet. Writers see it, readers do not. */
export function $isBlankItem(node: LexicalNode | null): boolean {
  if (!node || !$isDefinedNode(node)) return false;
  return !!ownerOf(definitionOf(node)) && !$hasContent(node);
}
