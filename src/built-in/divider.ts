import {
  $createHorizontalRuleNode,
  HorizontalRuleNode,
} from '@lexical/react/LexicalHorizontalRuleNode';
import { Minus } from 'lucide-react';
import { defineNodeBlock } from '../define-node-block.ts';
import {
  horizontalRuleTransformer,
  registerHorizontalRule,
} from '../horizontal-rule.ts';

export const divider = defineNodeBlock({
  type: 'divider',
  label: 'Divider',
  hint: '---',
  icon: Minus,
  nodes: [HorizontalRuleNode],
  create: () => $createHorizontalRuleNode(),
  markdown: [horizontalRuleTransformer],
  register: registerHorizontalRule,
});
