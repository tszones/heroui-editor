import { $isListItemNode } from '@lexical/list';
import { $isQuoteNode } from '@lexical/rich-text';
import { $isElementNode, type ElementNode, type LexicalNode } from 'lexical';
import { textBlockSpecs } from './block-registry.ts';
import { $isBlockContainer, $isTitledBlock } from './block-tree.ts';
import type { BlockType } from './blocks.ts';
import { $isCodeGroupNode } from './code-group-node.ts';

/** Holds one run of text, so it can become any other text block. */
export function $isTextBlock(node: LexicalNode): node is ElementNode {
  if ($isListItemNode(node)) return true;
  return (
    $isElementNode(node) &&
    !$isCodeGroupNode(node) &&
    !$isBlockContainer(node) &&
    textBlockSpecs.some((spec) => spec.matches(node))
  );
}

export const $isConvertible = (node: LexicalNode) =>
  $isTextBlock(node) ||
  $isTitledBlock(node) ||
  $isCodeGroupNode(node) ||
  ($isQuoteNode(node) && node.isShadowRoot());

/** Id of the block type, as in the menus. Lists count per item. */
export function $blockTypeOf(node: LexicalNode): BlockType | null {
  const subject = $isListItemNode(node) ? node.getParent() : node;
  if (!subject) return null;
  return textBlockSpecs.find((spec) => spec.matches(subject))?.id ?? null;
}
