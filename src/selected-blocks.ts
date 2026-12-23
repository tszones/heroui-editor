import { $getSelection, $isNodeSelection } from 'lexical';
import type { BlockSelection } from './block-selection.ts';
import { $blocksByKey, type BlockNode } from './block-tree.ts';

/** Without the class itself, which only an editor being written in needs. */
export const $isBlockSelection = (value: unknown): value is BlockSelection =>
  $isNodeSelection(value) && 'head' in value;

/** The selected blocks in reading order, or none while text is selected. */
export function $selectedBlocks(): BlockNode[] {
  const selection = $getSelection();
  return $isBlockSelection(selection) ? $blocksByKey(selection._nodes) : [];
}
