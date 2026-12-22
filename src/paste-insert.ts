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
  $isRootOrShadowRoot,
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

const $isListPart = (node: LexicalNode | null) =>
  $isListItemNode(node) || $isListNode(node);

/**
 * Pasted blocks take the place of the empty line at the caret. Lexical can do
 * this while it inserts, but it then loses its place when that line was the
 * only one in a list, a column or a callout.
 */
function $removeEmptyLine(line: LexicalNode): void {
  let node: LexicalNode | null = line;
  while ($isElementNode(node) && node.isEmpty()) {
    const parent: LexicalNode | null = node.getParent();
    node.remove(true);
    node = $isListPart(parent) ? parent : null;
  }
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
  const line = selection.anchor.getNode();
  const caret = $insertNodeToNearestRootAtCaret(
    nodes[0],
    $caretFromPoint(selection.anchor, 'next'),
    { $shouldSplit: () => false }
  );
  caret.splice(0, nodes.slice(1));
  if (!$isRootOrShadowRoot(line)) $removeEmptyLine(line);
  nodes.at(-1)?.selectEnd();
}
