import {
  $findMatchingParent,
  $isElementNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';

/** The paragraph, heading, list entry or quote around a node. */
export const $textLine = (node: LexicalNode): ElementNode | null =>
  $findMatchingParent(
    node,
    (parent): parent is ElementNode =>
      $isElementNode(parent) && !parent.isInline()
  );
