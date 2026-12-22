import { CodeNode } from '@lexical/code';
import { $isListNode } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { QuoteNode } from '@lexical/rich-text';
import { TableNode } from '@lexical/table';
import {
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  type Klass,
  type LexicalNode,
} from 'lexical';
import type { StyledBlock } from './block-style-model.ts';
import { CalloutNode } from './callout-node.ts';
import { $codeHost, CodeGroupNode } from './code-group-node.ts';
import { SplitBlockNode } from './split-block.ts';

const fixedKinds: readonly [Klass<LexicalNode>, StyledBlock][] = [
  [TableNode, 'table'],
  [CodeNode, 'code'],
  [CodeGroupNode, 'code'],
  [QuoteNode, 'quote'],
  [HorizontalRuleNode, 'divider'],
  [CalloutNode, 'callout'],
];

/** By type, because these two draw themselves with their style. */
const drawnKinds: Record<string, StyledBlock | undefined> = {
  image: 'image',
  'media-embed': 'embed',
};

/** The kind of styled block a node is, or null for every other node. */
export function $styledBlockOf(node: LexicalNode): StyledBlock | null {
  if ($isListNode(node)) {
    const type = node.getListType();
    return type === 'check' || type === 'number' ? type : null;
  }
  if (node instanceof SplitBlockNode)
    return node.getLayout() === 'collapsible' ? 'collapsible' : null;
  return (
    fixedKinds.find(([klass]) => node instanceof klass)?.[1] ??
    drawnKinds[node.getType()] ??
    null
  );
}

/**
 * The closest styled block around a node. A nested list belongs to its parent
 * list, and grouped code to its group.
 */
export function $closestStyledBlock(node: LexicalNode): LexicalNode | null {
  let block: LexicalNode | null = node;
  while (block && !$styledBlockOf(block)) block = block.getParent();
  while ($isListNode(block)) {
    const outer: LexicalNode | null | undefined = block
      .getParent()
      ?.getParent();
    if (!outer || !$isListNode(outer) || !$styledBlockOf(outer)) break;
    block = outer;
  }
  return block && $codeHost(block);
}

/** The styled block that holds the caret or the selected node. */
export function $selectedStyledBlock(): LexicalNode | null {
  const selection = $getSelection();
  if ($isNodeSelection(selection)) {
    const [node] = selection.getNodes();
    return node ? $closestStyledBlock(node) : null;
  }
  if (!$isRangeSelection(selection)) return null;
  const block = $closestStyledBlock(selection.anchor.getNode());
  if (!block || selection.isCollapsed()) return block;
  return $closestStyledBlock(selection.focus.getNode())?.is(block)
    ? block
    : null;
}
