import { $isListItemNode } from '@lexical/list';
import { $findMatchingParent } from '@lexical/utils';
import {
  $getSelection,
  $isRangeSelection,
  INDENT_CONTENT_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalEditor,
  OUTDENT_CONTENT_COMMAND,
} from 'lexical';

/**
 * Tab and Shift+Tab nest and unnest list items. The handler is scoped to lists
 * on purpose: outside a list, Tab must keep moving focus out of the editor.
 */
export function registerTabIndentation(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_TAB_COMMAND,
    (event) => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return false;

      const anchor = selection.anchor.getNode();
      const item = $findMatchingParent(anchor, $isListItemNode);
      if (!item) return false;

      event.preventDefault();
      editor.dispatchCommand(
        event.shiftKey ? OUTDENT_CONTENT_COMMAND : INDENT_CONTENT_COMMAND,
        undefined
      );
      return true;
    },
    // Lower priority than the editor default, so this runs before rich-text
    // turns Tab into a tab character.
    1
  );
}
