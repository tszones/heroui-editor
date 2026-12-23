import { INSERT_HORIZONTAL_RULE_COMMAND } from '@lexical/react/LexicalHorizontalRuleNode';
import { COMMAND_PRIORITY_EDITOR, type LexicalEditor } from 'lexical';

/** Registers the command behind `---` input rules, the slash menu, and the toolbar. */
export function registerHorizontalRule(
  editor: LexicalEditor,
  $insert: (editor: LexicalEditor) => void
): () => void {
  return editor.registerCommand(
    INSERT_HORIZONTAL_RULE_COMMAND,
    () => {
      if (editor.isEditable()) $insert(editor);
      return true;
    },
    COMMAND_PRIORITY_EDITOR
  );
}

export function insertHorizontalRule(editor: LexicalEditor): void {
  if (!editor.isEditable()) return;
  editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined);
}
