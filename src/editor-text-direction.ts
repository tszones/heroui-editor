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
  RootNode,
  SKIP_DOM_SELECTION_TAG,
  TextNode,
} from 'lexical';
import type { SplitBlockNode } from './split-block.ts';
import {
  type DirectionKind,
  type DirectionTree,
  settleDirection,
  type TextDirection,
} from './text-direction.ts';

const isBlock = (node: LexicalNode): node is ElementNode =>
  $isElementNode(node) && !node.isInline();

/**
 * By type, not by class: an editor made of a few blocks would otherwise carry
 * tables, code and columns only to ask whether it has them.
 */
const kinds: Record<string, DirectionKind> = {
  code: 'none',
  'code-group': 'none',
  table: 'grid',
  tablerow: 'inside',
  tablecell: 'inside',
  'split-lane': 'inside',
};

function kindOf(node: ElementNode): DirectionKind {
  const type = node.getType();
  if (type === 'split') {
    const layout = (node as SplitBlockNode).getLayout();
    return layout === 'split' || layout === 'columns' ? 'grid' : 'text';
  }
  return kinds[type] ?? 'text';
}

/** Blocks whose own change can give them another direction. */
const settled = [
  'paragraph',
  'heading',
  'quote',
  'pull-quote',
  'list',
  'table',
  'callout',
  'split',
];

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
    node.getType() === 'list' ? [] : node.getChildren().filter(isBlock),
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
  const blocks = settled.flatMap(
    (type) => editor._nodes.get(type)?.klass ?? []
  );
  // Lexical moves the focus together with the caret, away from a field in use.
  const root = editor.getRootElement();
  const isElsewhere = root && !root.contains(root.ownerDocument.activeElement);
  editor.update($settle, {
    tag: isElsewhere
      ? [HISTORY_MERGE_TAG, SKIP_DOM_SELECTION_TAG]
      : HISTORY_MERGE_TAG,
  });
  return mergeRegister(
    editor.registerNodeTransform(TextNode, collect),
    ...blocks.map((klass) => editor.registerNodeTransform(klass, collect)),
    // Lexical runs the root last, when every changed block is known.
    editor.registerNodeTransform(RootNode, $settle)
  );
}
