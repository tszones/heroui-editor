import { $createListItemNode, $isListItemNode } from '@lexical/list';
import { $isTableSelection } from '@lexical/table';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
  type RangeSelection,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

import { $blockAt } from './block-tree.ts';

/**
 * A toolbar can be pressed before anyone has clicked into the text. The command
 * then starts at the beginning of the document instead of doing nothing.
 */
export function ensureSelection(editor: LexicalEditor): void {
  if (editor.getEditorState().read($getSelection)) return;
  editor.update(
    () => {
      if (!$getSelection()) $getRoot().selectStart();
    },
    { tag: SKIP_SCROLL_INTO_VIEW_TAG }
  );
}

/**
 * The caret to insert at: a new line below selected blocks, and the end of the
 * document when nobody has been in it.
 */
export function $ensureCaret(): RangeSelection {
  const selection = $getSelection();
  if ($isRangeSelection(selection)) return selection;
  if ($isTableSelection(selection))
    return selection.anchor.getNode().selectEnd();
  const block = $blockAt(selection?.getNodes().at(-1) ?? null);
  if (!block) return $getRoot().selectEnd();
  const line = $isListItemNode(block)
    ? $createListItemNode()
    : $createParagraphNode();
  block.insertAfter(line);
  return line.select();
}
