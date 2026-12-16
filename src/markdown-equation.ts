import type {
  MultilineElementTransformer,
  TextMatchTransformer,
} from '@lexical/markdown';
import { $getEditor } from 'lexical';
import { $createEquationNode, EquationNode } from './equation-node.tsx';

/** A standalone display equation on a single source line. */
export const displayMath: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [],
  regExpStart: /^\$\$(.+)\$\$\s*$/,
  replace: () => false,
  handleImportAfterStartMatch({ rootNode, startMatch, startLineIndex }) {
    if (!$getEditor().hasNodes([EquationNode]) || !startMatch[1].trim())
      return null;
    rootNode.append($createEquationNode(startMatch[1].trim()));
    return [true, startLineIndex];
  },
  export(node) {
    return node instanceof EquationNode && !node.isInline()
      ? '$$' + node.getTextContent() + '$$'
      : null;
  },
};

/** Explicit inline delimiters keep dollar amounts and normal typing untouched. */
export const inlineMath: TextMatchTransformer = {
  type: 'text-match',
  dependencies: [],
  importRegExp: /\\\((.+?)\\\)/,
  regExp: /\\\((.+?)\\\)$/,
  replace(node, match) {
    if (
      !$getEditor().hasNodes([EquationNode]) ||
      !match[1].trim() ||
      node.hasFormat('code')
    )
      return;
    node.replace($createEquationNode(match[1], true));
  },
  export(node) {
    return node instanceof EquationNode && node.isInline()
      ? '\\(' + node.getTextContent() + '\\)'
      : null;
  },
};
