import { ChevronsUpDown, Columns2, Columns3, PanelTop } from 'lucide-react';
import { defineNodeBlock } from '../define-node-block.ts';
import { splitTransformer } from '../markdown-blocks.ts';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  SplitBlockNode,
  SplitLaneNode,
} from '../split-block.ts';
import { registerSplitBlock } from '../split-block-keys.ts';

const layouts = [
  ['split', 'Two columns', Columns2, 'front / back'],
  ['columns', 'Three columns', Columns3, ''],
  ['sideBySide', 'Columns', Columns2, ''],
  ['card', 'Card', PanelTop, 'title / body'],
  ['collapsible', 'Collapsible section', ChevronsUpDown, 'toggle'],
] as const;

/** One node class with five layouts, each a block of its own in the menus. */
export const regions = layouts.map(([layout, label, icon, hint]) =>
  defineNodeBlock({
    type: layout,
    label,
    icon,
    hint,
    group: 'layout',
    // Made by dropping a block beside another.
    isHidden: layout === 'sideBySide',
    nodes: [SplitBlockNode, SplitLaneNode],
    create: () => $createSplitBlockNode(layout),
    matches: (node) => $isSplitBlockNode(node) && node.getLayout() === layout,
    markdown: [splitTransformer],
    register: registerSplitBlock,
  })
);
