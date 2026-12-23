import { CodeNode } from '@lexical/code';
import { $isListNode } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { QuoteNode } from '@lexical/rich-text';
import { TableNode } from '@lexical/table';
import type { Klass, LexicalNode } from 'lexical';
import type { StyledBlock } from './block-style-model.ts';
import { CalloutNode } from './callout-node.ts';
import { CodeGroupNode } from './code-group-node.ts';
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
