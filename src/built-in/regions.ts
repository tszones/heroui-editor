import { defineNodeBlock } from '../define-node-block.ts';
import { lateIcon } from '../late-icon.tsx';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  SplitBlockNode,
  SplitLaneNode,
} from '../split-block.ts';
import { registerLanes } from '../split-block-lanes.ts';

const layouts = [
  ['split', 'Two columns', lateIcon('Columns2'), 'side by side'],
  ['columns', 'Three columns', lateIcon('Columns3'), ''],
  ['sideBySide', 'Columns', lateIcon('Columns2'), ''],
  ['card', 'Card', lateIcon('PanelTop'), 'title / body'],
  ['collapsible', 'Collapsible section', lateIcon('ChevronsUpDown'), 'toggle'],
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
    register: registerLanes,
  })
);
