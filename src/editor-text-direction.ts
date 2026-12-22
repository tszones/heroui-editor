import { $isCodeNode } from '@lexical/code';
import { $isListNode, ListNode } from '@lexical/list';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableNode,
} from '@lexical/table';
import {
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  $isTextNode,
  type ElementNode,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  type NodeKey,
  ParagraphNode,
  RootNode,
  TextNode,
} from 'lexical';
import { CalloutNode } from './callout-node.ts';
import { $isCodeGroupNode } from './code-group-node.ts';
import { PullQuoteNode } from './pull-quote-node.ts';
import {
  $isSplitBlockNode,
  $isSplitLaneNode,
  SplitBlockNode,
} from './split-block.ts';
import {
  type DirectionKind,
  type DirectionTree,
  settleDirection,
  type TextDirection,
} from './text-direction.ts';

const isBlock = (node: LexicalNode): node is ElementNode =>
  $isElementNode(node) && !node.isInline();

function kindOf(node: ElementNode): DirectionKind {
  if ($isCodeNode(node) || $isCodeGroupNode(node)) return 'none';
  if ($isTableNode(node)) return 'grid';
  if ($isSplitBlockNode(node)) {
    const layout = node.getLayout();
    return layout === 'split' || layout === 'columns' ? 'grid' : 'text';
  }
  if ($isTableRowNode(node) || $isTableCellNode(node) || $isSplitLaneNode(node))
    return 'inside';
  return 'text';
}

function $someText(
  node: LexicalNode,
  visit: (text: string) => boolean
): boolean {
  if ($isTextNode(node)) return visit(node.getTextContent());
  return (
    $isElementNode(node) &&
    node.getChildren().some((child) => $someText(child, visit))
  );
}

const nodes: DirectionTree<ElementNode> = {
  kind: kindOf,
  blocks: (node) =>
    // Items follow their list, so the markers stay in one line.
    $isListNode(node) ? [] : node.getChildren().filter(isBlock),
  someText: $someText,
  direction: (node) => node.getDirection(),
  setDirection: (node, direction) => {
    node.setDirection(direction);
  },
};

function $settleBlock(block: LexicalNode, base: TextDirection) {
  if (!isBlock(block)) return;
  const before = block.getPreviousSibling();
  settleDirection(
    nodes,
    block,
    base,
    before && isBlock(before) ? (before.getDirection() ?? base) : null
  );
}

/**
 * Blocks read in the direction of their text, whatever language the interface
 * has. The interface direction sits on the root and covers blocks without
 * letters, such as the first empty line. Loading a document runs this too.
 */
export function registerTextDirection(
  editor: LexicalEditor,
  base: TextDirection
): () => void {
  const changed = new Set<NodeKey>();
  const collect = (node: LexicalNode) => {
    const block = node.getTopLevelElement();
    if (block) changed.add(block.getKey());
  };
  const $settle = () => {
    const root = $getRoot();
    if (root.getDirection() !== base) root.setDirection(base);
    if (changed.size === 0) return;
    // In document order, because a block without letters looks at the one before.
    const blocks =
      changed.size === 1
        ? [...changed].map((key) => $getNodeByKey(key))
        : root.getChildren().filter((block) => changed.has(block.getKey()));
    changed.clear();
    for (const block of blocks)
      if (block?.isAttached()) $settleBlock(block, base);
  };
  const blocks = [
    ParagraphNode,
    HeadingNode,
    QuoteNode,
    PullQuoteNode,
    ListNode,
    TableNode,
    CalloutNode,
    SplitBlockNode,
  ].filter((klass) => editor.hasNodes([klass]));
  editor.update($settle, { tag: HISTORY_MERGE_TAG });
  return mergeRegister(
    editor.registerNodeTransform(TextNode, collect),
    ...blocks.map((klass) => editor.registerNodeTransform(klass, collect)),
    // Lexical runs the root last, when every changed block is known.
    editor.registerNodeTransform(RootNode, $settle)
  );
}
