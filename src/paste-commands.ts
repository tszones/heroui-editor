import { $insertGeneratedNodes } from '@lexical/clipboard';
import { $isCodeNode } from '@lexical/code';
import { $isListItemNode } from '@lexical/list';
import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
} from '@lexical/table';
import {
  $findMatchingParent,
  $isParagraphNode,
  $isRangeSelection,
  type BaseSelection,
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  type LexicalNode,
  type ParagraphNode,
  type RangeSelection,
  SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
} from 'lexical';
import { $insertBlocks, $laneOf } from './block-split.ts';
import { $isBlock } from './is-block.ts';
import {
  $continuesText,
  $fillEmptyBlock,
  $insertLines,
} from './paste-insert.ts';

/** The first paragraph goes on with the line, and the last one with the rest. */
function $insertParagraphs(
  [first, ...others]: ParagraphNode[],
  selection: RangeSelection
): void {
  selection.insertNodes(first.getChildren());
  const last = others.at(-1);
  if (!last) return;
  const lane = $laneOf(selection.anchor.getNode());
  const line = $findMatchingParent(selection.anchor.getNode(), $isBlock);
  const before = lane?.getChildrenSize();
  $insertBlocks(others, selection);
  const rest = last.getNextSibling();
  // Splitting the line left one more than what was pasted.
  const isSplit = lane?.getChildrenSize() === (before ?? 0) + others.length + 1;
  if (!isSplit || !$isParagraphNode(line) || !$isParagraphNode(rest)) return;
  const end = last.getChildrenSize();
  last.append(...rest.getChildren());
  rest.remove(true);
  last.select(end, end);
}

/**
 * Blocks copied in this editor skip the import above. In a list entry Lexical
 * would put them beside the text of that entry, where only text can be. In a
 * column it would keep nothing but their text.
 */
export function registerBlockPaste(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
    ({ nodes, selection }) => {
      if (!($isRangeSelection(selection) && nodes.every($isBlock)))
        return false;
      if ($fillEmptyBlock(nodes, selection)) return true;
      if ($insertLines(nodes, selection)) return true;
      const line = selection.anchor.getNode();
      if ($findMatchingParent(line, $isCodeNode)) return false;
      const inList = $findMatchingParent(line, $isListItemNode) !== null;
      if (!inList && !$laneOf(line)) return false;
      if (inList && $continuesText(line, nodes)) return false;
      if (!selection.isCollapsed()) selection.removeText();
      if (nodes.every($isParagraphNode)) $insertParagraphs(nodes, selection);
      else $insertBlocks(nodes, selection);
      return true;
    },
    COMMAND_PRIORITY_EDITOR
  );
}

/** The table with its cells taken out, one below the other. */
const $cellBlocks = (table: LexicalNode): LexicalNode[] =>
  $isTableNode(table)
    ? table
        .getChildren()
        .filter($isTableRowNode)
        .flatMap((row) => row.getChildren().filter($isTableCellNode))
        .flatMap((cell) => cell.getChildren())
    : [table];

/**
 * A cell holds no table. Lexical then drops all of the content, so what the
 * table says goes in as text. A table on its own fills the cells around.
 */
export function registerPasteInCell(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
    ({ nodes, selection }) => {
      if (
        nodes.length < 2 ||
        !nodes.some($isTableNode) ||
        !$isRangeSelection(selection) ||
        !$findMatchingParent(selection.anchor.getNode(), $isTableCellNode) ||
        !$findMatchingParent(selection.focus.getNode(), $isTableCellNode)
      )
        return false;
      $insertPastedNodes(editor, selection, nodes.flatMap($cellBlocks));
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}

/** Inserts parsed content at the selection in the pasted order. */
export function $insertPastedNodes(
  editor: LexicalEditor,
  selection: BaseSelection,
  nodes: LexicalNode[]
): void {
  // Let the table extension paste into existing cells before inserting blocks.
  if (
    editor.dispatchCommand(SELECTION_INSERT_CLIPBOARD_NODES_COMMAND, {
      nodes,
      selection,
    })
  )
    return;
  if (
    !$isRangeSelection(selection) ||
    $continuesText(selection.anchor.getNode(), nodes)
  ) {
    $insertGeneratedNodes(editor, nodes, selection);
    return;
  }

  // A normal range insertion merges the first heading or code block into the
  // surrounding paragraph. Split once and keep structured blocks intact.
  if (!selection.isCollapsed()) selection.removeText();
  if (!$fillEmptyBlock(nodes, selection)) $insertBlocks(nodes, selection);
}
