import { $isDecoratorNode, $isElementNode, type LexicalNode } from 'lexical';

/** Stands on its own line, unlike text and what is part of it. */
export const $isBlock = (node: LexicalNode) =>
  ($isElementNode(node) || $isDecoratorNode(node)) && !node.isInline();
