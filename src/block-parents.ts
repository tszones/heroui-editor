import { $parentBlock } from './block-around.ts';
import type { BlockNode } from './block-tree.ts';

export function $withParents(block: BlockNode): BlockNode[] {
  const chain: BlockNode[] = [];
  for (
    let current: BlockNode | null = block;
    current;
    current = $parentBlock(current)
  )
    chain.push(current);
  return chain;
}
