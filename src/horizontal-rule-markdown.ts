import type { ElementTransformer } from '@lexical/markdown';
import {
  $createHorizontalRuleNode,
  $isHorizontalRuleNode,
  HorizontalRuleNode,
} from '@lexical/react/LexicalHorizontalRuleNode';
import { $createParagraphNode } from 'lexical';

export const horizontalRuleTransformer: ElementTransformer = {
  type: 'element',
  dependencies: [HorizontalRuleNode],
  regExp: /^---$/,
  triggerOnEnter: true,
  export: (node) => ($isHorizontalRuleNode(node) ? '---' : null),
  replace: (parentNode) => {
    const rule = $createHorizontalRuleNode();
    const paragraph = $createParagraphNode();
    parentNode.replace(rule);
    rule.insertAfter(paragraph);
    paragraph.select();
  },
};
