import { $insertGeneratedNodes } from '@lexical/clipboard';
import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  $findMatchingParent,
  $isParagraphNode,
  $isRangeSelection,
  type BaseSelection,
  COMMAND_PRIORITY_EDITOR,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
  SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
} from 'lexical';
import { $insertBlocks } from './block-split.ts';
import { $isBlock } from './is-block.ts';

/** Text and paragraphs continue the sentence; list entries join a list. */
function $continuesText(anchor: LexicalNode, nodes: LexicalNode[]): boolean {
  if (nodes.every((node) => $isParagraphNode(node) || !$isBlock(node)))
    return true;
  return (
    nodes.every($isListNode) && !!$findMatchingParent(anchor, $isListItemNode)
  );
}

/** Text goes on where the caret is, and blocks stand on their own. */
export function $insertNodesAt(
  nodes: LexicalNode[],
  selection: RangeSelection
): void {
  if ($continuesText(selection.anchor.getNode(), nodes))
    selection.insertNodes(nodes);
  else $insertBlocks(nodes, selection);
}

/**
 * Blocks copied in this editor skip the import above. In a list entry Lexical
 * would put them beside the text of that entry, where only text can be.
 */
export function registerBlockPaste(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
    ({ nodes, selection }) => {
      if (!($isRangeSelection(selection) && nodes.every($isBlock)))
        return false;
      const line = selection.anchor.getNode();
      if (
        !$findMatchingParent(line, $isListItemNode) ||
        $continuesText(line, nodes)
      )
        return false;
      if (!selection.isCollapsed()) selection.removeText();
      $insertBlocks(nodes, selection);
      return true;
    },
    COMMAND_PRIORITY_EDITOR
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
  $insertBlocks(nodes, selection);
}
