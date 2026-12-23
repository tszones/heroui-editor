import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  COMMAND_PRIORITY_NORMAL,
  type LexicalEditor,
  PASTE_COMMAND,
  PASTE_TAG,
  SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
} from 'lexical';
import { $inlineContent } from './image-caption.ts';
import { $selectedCaption } from './image-caption-selected.ts';
import { externalClipboardData } from './link-paste.ts';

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

/**
 * Lexical starts a paragraph for every line of plain text, which a caption
 * cannot hold. Comes after the Markdown rules, which read formatted text.
 */
export function registerCaptionLines(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const data = externalClipboardData(event);
      const text = data?.getData('text/plain');
      if (!text || data?.types.includes('text/html')) return false;
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || !$selectedCaption(selection))
        return false;
      event.preventDefault();
      $addUpdateTag(PASTE_TAG);
      selection.insertRawText(text.replace(/\r\n?/g, '\n'));
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
