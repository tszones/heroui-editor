import {
  $getTableNodeFromLexicalNodeOrThrow,
  $isTableNode,
} from '@lexical/table';
import {
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_NORMAL,
  KEY_ARROW_LEFT_COMMAND,
  KEY_ARROW_RIGHT_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
} from 'lexical';
import { $selectedCell } from './table-insert.ts';

/** The table around the selection, or the one just before its paragraph. */
function $nearTable(): { side: LexicalNode; block: LexicalNode } | null {
  const cell = $selectedCell();
  if (cell)
    return { side: $getTableNodeFromLexicalNodeOrThrow(cell), block: cell };
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const block = selection.focus.getNode().getTopLevelElement();
  return block && $isTableNode(block.getPreviousSibling())
    ? { side: block, block }
    : null;
}

/** Whether nothing of the block comes before the caret, or after it. */
function $atEdge(block: LexicalNode, end: boolean): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return true;
  const { focus } = selection;
  let node: LexicalNode = focus.getNode();
  const size = $isElementNode(node)
    ? node.getChildrenSize()
    : node.getTextContentSize();
  if (focus.offset !== (end ? size : 0)) return false;
  while (!node.is(block)) {
    if (end ? node.getNextSibling() : node.getPreviousSibling()) return false;
    const parent = node.getParent();
    if (!parent) return false;
    node = parent;
  }
  return true;
}

/**
 * Lexical's tables read the left key as "back". In a right-to-left table back
 * is on the right, so they get the opposite key there.
 */
export function registerTableArrows(editor: LexicalEditor): () => void {
  let isSwapped = false;
  let isMissed = false;
  const pairs = [
    [KEY_ARROW_LEFT_COMMAND, KEY_ARROW_RIGHT_COMMAND],
    [KEY_ARROW_RIGHT_COMMAND, KEY_ARROW_LEFT_COMMAND],
  ] as const;
  const swap = (
    event: KeyboardEvent,
    opposite: (typeof pairs)[number][1]
  ): boolean => {
    if (isSwapped) return false;
    const near = $nearTable();
    const element = near && editor.getElementByKey(near.side.getKey());
    if (!near || !element || getComputedStyle(element).direction !== 'rtl')
      return false;
    isSwapped = true;
    isMissed = false;
    try {
      if (editor.dispatchCommand(opposite, event) && !isMissed) return true;
    } finally {
      isSwapped = false;
    }
    // At this edge the table would move the wrong way: the browser moves.
    return $atEdge(near.block, opposite === KEY_ARROW_LEFT_COMMAND);
  };
  return mergeRegister(
    ...pairs.flatMap(([command, opposite]) => [
      editor.registerCommand(
        command,
        (event) => swap(event, opposite),
        COMMAND_PRIORITY_HIGH
      ),
      // Only the tables get the swapped key.
      editor.registerCommand(
        command,
        () => {
          isMissed = isSwapped;
          return isSwapped;
        },
        COMMAND_PRIORITY_NORMAL
      ),
    ])
  );
}
