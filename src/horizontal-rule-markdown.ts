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
  // `***` and longer lines are only read, not typed.
  regExp: /^(?:-{3,}|\*{3,}|_{3,})\s*$/,
  triggerOnEnter: true,
  export: (node) => ($isHorizontalRuleNode(node) ? '---' : null),
  replace: (parentNode, _children, [line], isImport) => {
    if (!isImport && line !== '---') return false;
    const rule = $createHorizontalRuleNode();
    const paragraph = $createParagraphNode();
    parentNode.replace(rule);
    rule.insertAfter(paragraph);
    paragraph.select();
  },
};
