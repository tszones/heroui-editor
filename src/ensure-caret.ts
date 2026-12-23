import { $createListItemNode, $isListItemNode } from '@lexical/list';
import { $isTableSelection } from '@lexical/table';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  type RangeSelection,
} from 'lexical';
import { $blockAt } from './block-around.ts';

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
