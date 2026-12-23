import {
  $createHorizontalRuleNode,
  HorizontalRuleNode,
} from '@lexical/react/LexicalHorizontalRuleNode';
import { HISTORY_PUSH_TAG, type LexicalEditor } from 'lexical';
import { Minus } from 'lucide-react';
import { defineNodeBlock } from '../define-node-block.ts';
import { registerHorizontalRule } from '../horizontal-rule.ts';
import { readWriting, whileWriting } from '../writing-on-demand.tsx';

/** The code that opens the text for a block comes with the writing part. */
function $insertWhenThere(editor: LexicalEditor): void {
  const part = readWriting();
  if (part) part.$insertDivider();
  else
    whileWriting(editor, ({ $insertDivider }) =>
      editor.update($insertDivider, { tag: HISTORY_PUSH_TAG })
    );
}

export const divider = defineNodeBlock({
  type: 'divider',
  label: 'Divider',
  hint: '---',
  icon: Minus,
  nodes: [HorizontalRuleNode],
  create: () => $createHorizontalRuleNode(),
  register: (editor) => registerHorizontalRule(editor, $insertWhenThere),
});
