import { $isListItemNode, $isListNode } from '@lexical/list';
import { mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_LOW,
  INSERT_LINE_BREAK_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  type ParagraphNode,
} from 'lexical';
import { $replaceItem } from './block-lists.ts';
import { $isSplitLaneNode, SplitLaneNode } from './split-block.ts';

/**
 * A column holds blocks. Beside a picture the caret is in the column itself, so
 * text typed there gets a paragraph, or it would be missing from exports.
 */
function $keepLines(lane: SplitLaneNode): void {
  if (lane.isEmpty()) {
    lane.append($createParagraphNode());
    return;
  }
  let line: ParagraphNode | null = null;
  for (const child of lane.getChildren()) {
    if (!child.isInline()) {
      line = null;
      continue;
    }
    if (!line) {
      line = $createParagraphNode();
      child.insertBefore(line, false);
    }
    line.append(child);
  }
}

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
  if (hasMore && $isListNode(rest)) rest.setStart(number);
  line.select();
  return true;
}

export function registerLaneLines(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(SplitLaneNode, $keepLines),
    editor.registerCommand(
      INSERT_PARAGRAPH_COMMAND,
      () => $openLine() || $leaveList(),
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      INSERT_LINE_BREAK_COMMAND,
      $openLine,
      COMMAND_PRIORITY_LOW
    )
  );
}
