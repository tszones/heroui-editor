import { $setBlocksType } from '@lexical/selection';
import { TextQuote } from 'lucide-react';
import { defineNodeBlock } from '../define-node-block.ts';
import { mirrored } from '../mirrored-icon.tsx';
import { $createPullQuoteNode, PullQuoteNode } from '../pull-quote-node.ts';

export const pullQuote = defineNodeBlock({
  type: 'pullQuote',
  label: 'Pull quote',
  icon: mirrored(TextQuote),
  nodes: [PullQuoteNode],
  create: () => $createPullQuoteNode(),
  convert: (selection) =>
    $setBlocksType(selection, () => $createPullQuoteNode()),
});
