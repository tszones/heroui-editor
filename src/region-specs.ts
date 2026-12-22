import { ChevronsUpDown, Columns2, Columns3, PanelTop } from 'lucide-react';
import type { BlockSpec } from './block-registry.ts';
import { $createSplitBlockNode, $isSplitBlockNode } from './split-block.ts';

/** Blocks with several editable regions: columns, cards and sections. */
export function regionSpecs(): BlockSpec[] {
  const layouts = [
    ['split', 'Two columns', Columns2, 'front / back'],
    ['columns', 'Three columns', Columns3, ''],
    ['sideBySide', 'Columns', Columns2, ''],
    ['card', 'Card', PanelTop, 'title / body'],
    ['collapsible', 'Collapsible section', ChevronsUpDown, 'toggle'],
  ] as const;
  return layouts.map(([id, label, icon, hint]) => ({
    id,
    label,
    icon,
    hint,
    surface: 'regions',
    // Made by dropping a block beside another.
    offMenu: id === 'sideBySide',
    create: () => $createSplitBlockNode(id),
    matches: (node) => $isSplitBlockNode(node) && node.getLayout() === id,
  }));
}
