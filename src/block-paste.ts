import { $isCodeNode } from '@lexical/code';
import { $isTableNode } from '@lexical/table';
import {
  $addUpdateTag,
  $getSelection,
  $isElementNode,
  $isEventFromEmbeddedInput,
  $isRangeSelection,
  COMMAND_PRIORITY_HIGH,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  PASTE_COMMAND,
  PASTE_TAG,
  type RangeSelection,
} from 'lexical';
import { $writeBelow } from './block-caret.ts';
import { holdsWholeBlocks } from './block-clipboard.ts';
import { $blockAt } from './block-tree.ts';

const $blockAtCaret = (selection: RangeSelection) =>
  $blockAt(selection.anchor.getNode());

/** Makes a line for the blocks below the text. An empty line is one already. */
function $openLine(selection: RangeSelection): boolean {
  if ($isTableNode($blockAtCaret(selection))) return false;
  if (!selection.isCollapsed()) selection.removeText();
  const block = $blockAtCaret(selection);
  if (!$isElementNode(block) || block.isEmpty()) return false;
  $writeBelow(block);
  return true;
}

/**
 * A copied paragraph usually continues the sentence it is pasted into. Blocks
 * that were copied whole go below the block with the caret instead.
 */
export function registerWholeBlockPaste(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const data = 'clipboardData' in event ? event.clipboardData : null;
      const selection = $getSelection();
      if (!data || !editor.isEditable() || !$isRangeSelection(selection))
        return false;
      if ($isEventFromEmbeddedInput(event) || !holdsWholeBlocks(data))
        return false;
      if ($isCodeNode($blockAtCaret(selection))) {
        selection.insertRawText(data.getData('text/plain'));
        $addUpdateTag(PASTE_TAG);
        event.preventDefault();
        return true;
      }
      if (!$openLine(selection)) return false;
      $addUpdateTag(HISTORY_PUSH_TAG);
      return editor.dispatchCommand(PASTE_COMMAND, event);
    },
    COMMAND_PRIORITY_HIGH
  );
}
