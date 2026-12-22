import {
  $convertToMarkdownString,
  type ElementTransformer,
} from '@lexical/markdown';
import { $isCodeGroupNode, CodeGroupNode } from './code-group-node.ts';
import { $markdownRules } from './markdown-rules.ts';
import {
  $isSplitBlockNode,
  $isSplitLaneNode,
  SplitBlockNode,
  SplitLaneNode,
} from './split-block.ts';

/** Markdown has no tabs, so grouped code becomes one fence after another. */
export const codeGroupTransformer: ElementTransformer = {
  type: 'element',
  dependencies: [CodeGroupNode],
  regExp: /^$/,
  replace: () => false,
  export: (node) =>
    $isCodeGroupNode(node)
      ? $convertToMarkdownString($markdownRules(), node).trim()
      : null,
};

/**
 * Split blocks export their lanes as consecutive blocks. Markdown has no
 * two-lane syntax, so importing the result gives two normal text blocks.
 */
export const splitTransformer: ElementTransformer = {
  type: 'element',
  dependencies: [SplitBlockNode, SplitLaneNode],
  regExp: /^$/,
  replace: () => false,
  export: (node) => {
    if (!$isSplitBlockNode(node)) return null;
    const lanes = node.getChildren().filter($isSplitLaneNode);
    return lanes
      .map((lane) => $convertToMarkdownString($markdownRules(), lane).trim())
      .filter((text) => text.length > 0)
      .join('\n\n');
  },
};
