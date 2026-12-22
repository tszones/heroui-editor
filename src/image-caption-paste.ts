import {
  $isRangeSelection,
  COMMAND_PRIORITY_NORMAL,
  type LexicalEditor,
  SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
} from 'lexical';
import { $inlineContent } from './image-caption.ts';
import { $selectedCaption } from './image-query.ts';

/** Pasted blocks become lines of the caption. Formatting and links stay. */
export function registerCaptionPaste(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
    ({ nodes, selection }) => {
      if (!$isRangeSelection(selection) || !$selectedCaption(selection))
        return false;
      selection.insertNodes($inlineContent(nodes));
      return true;
    },
    // Before the table rule, which would look for a cell around the caret.
    COMMAND_PRIORITY_NORMAL
  );
}
