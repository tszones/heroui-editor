import { $createNodeSelection, $isDecoratorNode, $setSelection } from 'lexical';
import type { BlockNode } from './block-tree.ts';
import { $isSplitBlockNode, $splitLanes } from './split-block.ts';

/** Puts the caret at one end of a block. Images and the like get selected. */
export function $caretIn(block: BlockNode, end: 'start' | 'end'): void {
  if ($isDecoratorNode(block)) {
    const selection = $createNodeSelection();
    selection.add(block.getKey());
    $setSelection(selection);
    return;
  }
  const text = $isSplitBlockNode(block) ? $splitLanes(block)[0] : block;
  if (end === 'start') text.selectStart();
  else text.selectEnd();
}
