import { $isTableCellNode, $isTableSelection } from '@lexical/table';
import {
  $createRangeSelection,
  $getSelection,
  $isTextNode,
  $setSelection,
  COMMAND_PRIORITY_CRITICAL,
  FORMAT_TEXT_COMMAND,
  type LexicalEditor,
  SELECTION_CHANGE_COMMAND,
  TEXT_TYPE_TO_FORMAT,
} from 'lexical';

/**
 * Formats a range of cells. Lexical lines the cells up by the first one, and
 * only if that holds a paragraph; after a heading or a list it skips cells.
 * Here the format is removed when all the text has it, and added otherwise.
 */
export function registerTableFormat(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    FORMAT_TEXT_COMMAND,
    (type) => {
      const selection = $getSelection();
      if (!$isTableSelection(selection)) return false;
      const nodes = selection.getNodes();
      const texts = nodes.filter($isTextNode);
      const isActive =
        texts.length > 0 && texts.every((text) => text.hasFormat(type));
      const target = isActive ? 0 : TEXT_TYPE_TO_FORMAT[type];
      const range = $createRangeSelection();
      for (const cell of nodes.filter($isTableCellNode)) {
        range.anchor.set(cell.getKey(), 0, 'element');
        range.focus.set(cell.getKey(), cell.getChildrenSize(), 'element');
        range.formatText(type, target);
      }
      $setSelection(selection);
      editor.dispatchCommand(SELECTION_CHANGE_COMMAND, undefined);
      return true;
    },
    COMMAND_PRIORITY_CRITICAL
  );
}
