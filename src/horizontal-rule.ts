import type { ElementTransformer } from '@lexical/markdown';
import {
  $createHorizontalRuleNode,
  $isHorizontalRuleNode,
  HorizontalRuleNode,
  INSERT_HORIZONTAL_RULE_COMMAND,
} from '@lexical/react/LexicalHorizontalRuleNode';
import { $insertNodeToNearestRoot } from '@lexical/utils';
import {
  $createParagraphNode,
  COMMAND_PRIORITY_EDITOR,
  type LexicalEditor,
} from 'lexical';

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

/** Registers the command behind `---` input rules, the slash menu, and the toolbar. */
export function registerHorizontalRule(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    INSERT_HORIZONTAL_RULE_COMMAND,
    () => {
      if (!editor.isEditable()) return true;
      $insertNodeToNearestRoot($createHorizontalRuleNode());
      return true;
    },
    COMMAND_PRIORITY_EDITOR
  );
}

export function insertHorizontalRule(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined);
}
