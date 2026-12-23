import { $isListItemNode, $isListNode } from '@lexical/list';
import { $isHeadingNode } from '@lexical/rich-text';
import {
  $findMatchingParent,
  $isElementNode,
  $isParagraphNode,
  type LexicalNode,
  type RangeSelection,
} from 'lexical';
import { $insertBlocks } from './block-split.ts';
import { $isBlock } from './is-block.ts';
import { $isSplitLaneNode } from './split-block.ts';
import { $splitTitle } from './split-lane-enter.ts';

/** Text and paragraphs continue the sentence; list entries join a list. */
export function $continuesText(
  anchor: LexicalNode,
  nodes: LexicalNode[]
): boolean {
  if (nodes.every((node) => $isParagraphNode(node) || !$isBlock(node)))
    return true;
  return (
    nodes.every($isListNode) && !!$findMatchingParent(anchor, $isListItemNode)
  );
}

/**
 * Several paragraphs in a column or a section. Lexical would run them together,
 * as in a field with one line. A title keeps the first of them.
 */
export function $insertLines(
  nodes: LexicalNode[],
  selection: RangeSelection
): boolean {
  if (nodes.length < 2 || !nodes.every($isParagraphNode)) return false;
  if (!selection.isCollapsed()) selection.removeText();
  const line = $findMatchingParent(selection.anchor.getNode(), (node) =>
    $isSplitLaneNode(node.getParent())
  );
  if (!$isParagraphNode(line) && !$isHeadingNode(line)) return false;
  const rest = $splitTitle(selection) ?? selection.insertParagraph();
  const [first, ...others] = nodes;
  const last = others.at(-1);
  if (!rest || !$isElementNode(last)) return false;
  line.append(...first.getChildren());
  for (const node of others) rest.insertBefore(node);
  last.selectEnd();
  last.append(...rest.getChildren());
  rest.remove();
  return true;
}

/** Text goes on where the caret is, and blocks stand on their own. */
export function $insertNodesAt(
  nodes: LexicalNode[],
  selection: RangeSelection
): void {
  if ($insertLines(nodes, selection)) return;
  if ($continuesText(selection.anchor.getNode(), nodes))
    selection.insertNodes(nodes);
  else $insertBlocks(nodes, selection);
}
