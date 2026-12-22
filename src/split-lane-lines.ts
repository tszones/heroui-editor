import { mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  INSERT_LINE_BREAK_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  type LexicalEditor,
  type ParagraphNode,
} from 'lexical';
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

export function registerLaneLines(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(SplitLaneNode, $keepLines),
    editor.registerCommand(
      INSERT_PARAGRAPH_COMMAND,
      $openLine,
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      INSERT_LINE_BREAK_COMMAND,
      $openLine,
      COMMAND_PRIORITY_LOW
    )
  );
}
