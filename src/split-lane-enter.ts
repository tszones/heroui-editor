import { $isListItemNode } from '@lexical/list';
import { mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
  $findMatchingParent,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_LOW,
  type ElementNode,
  INSERT_LINE_BREAK_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
} from 'lexical';
import { $replaceItem } from './block-lists.ts';
import { $isTitleLane } from './block-tree.ts';
import { $countOn } from './list-continue.ts';
import {
  $isSplitBlockNode,
  $isSplitLaneNode,
  $splitLanes,
} from './split-block.ts';

/** Enter beside a picture. Lexical would leave the columns. */
function $openLine(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const lane = selection.anchor.getNode();
  if (!$isSplitLaneNode(lane)) return false;
  const line = $createParagraphNode();
  lane.splice(selection.anchor.offset, 0, [line]);
  line.select();
  return true;
}

/**
 * Cuts a title at the caret and puts what is behind it on top of the text below.
 * Returns that new line, or null when the caret is not in a title.
 */
export function $splitTitle(selection: RangeSelection): ElementNode | null {
  const lane = $findMatchingParent(
    selection.focus.getNode(),
    (node) => $isSplitLaneNode(node) && $isTitleLane(node)
  );
  const block = lane?.getParent();
  if (!lane?.isParentOf(selection.anchor.getNode())) return null;
  const body = $isSplitBlockNode(block) && $splitLanes(block)[1];
  if (!body) return null;
  if (!selection.isCollapsed()) selection.removeText();
  const line = selection.insertParagraph();
  if (!line) return null;
  const first = body.getFirstChild();
  const isUnused = body.getChildrenSize() === 1 && $isParagraphNode(first);
  if (isUnused && first.isEmpty()) first.replace(line);
  else body.splice(0, 0, [line]);
  if (!block.isOpen()) block.setOpen(true);
  return line;
}

/** Enter in a title goes on below it. */
function $leaveTitle(): boolean {
  const selection = $getSelection();
  const line = $isRangeSelection(selection) && $splitTitle(selection);
  if (!line) return false;
  line.selectStart();
  return true;
}

/** Enter in an empty entry ends a list. Lexical only does this at the root. */
function $leaveList(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const node = selection.anchor.getNode();
  const item: LexicalNode | null = $isListItemNode(node)
    ? node
    : node.getParent();
  if (!$isListItemNode(item)) return false;
  const list = item.getParent();
  if (item.getTextContent().trim() || !$isSplitLaneNode(list?.getParent()))
    return false;
  if (!item.getChildren().every($isTextNode)) return false;
  const line = $createParagraphNode();
  const hasMore = item.getNextSibling() !== null;
  const number = item.getValue();
  $replaceItem(item, line);
  const rest = line.getNextSibling();
  if (hasMore) $countOn(rest, number);
  line.select();
  return true;
}

export function registerLaneLines(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerCommand(
      INSERT_PARAGRAPH_COMMAND,
      () => $leaveTitle() || $openLine() || $leaveList(),
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      INSERT_LINE_BREAK_COMMAND,
      $openLine,
      COMMAND_PRIORITY_LOW
    )
  );
}
