import { $insertGeneratedNodes } from '@lexical/clipboard';
import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  $caretFromPoint,
  $findMatchingParent,
  $insertNodeToNearestRootAtCaret,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  type BaseSelection,
  type LexicalEditor,
  type LexicalNode,
  SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
} from 'lexical';

export const $isBlock = (node: LexicalNode) =>
  ($isElementNode(node) || $isDecoratorNode(node)) && !node.isInline();

/** Text and paragraphs continue the sentence; list entries join a list. */
function $continuesText(anchor: LexicalNode, nodes: LexicalNode[]): boolean {
  if (nodes.every((node) => $isParagraphNode(node) || !$isBlock(node)))
    return true;
  return (
    nodes.every($isListNode) && !!$findMatchingParent(anchor, $isListItemNode)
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
  const caret = $insertNodeToNearestRootAtCaret(
    nodes[0],
    $caretFromPoint(selection.anchor, 'next'),
    { $shouldSplit: () => false, removeEmptyDestination: true }
  );
  caret.splice(0, nodes.slice(1));
  nodes.at(-1)?.selectEnd();
}
