import { $isCodeNode } from '@lexical/code';
import type { LexicalNode } from 'lexical';

/** True inside a code block. */
export const $isInCode = (node: LexicalNode): boolean =>
  $isCodeNode(node) || node.getParents().some($isCodeNode);
