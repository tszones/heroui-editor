import { $isListItemNode } from '@lexical/list';
import type { LexicalEditor, NodeKey } from 'lexical';
import { $moveBlocks, editBlocks } from './block-edit.ts';
import { $blockHolder, $heldBlocks, type BlockNode } from './block-tree.ts';

/** True when Tab has something to do: only list items can be nested. */
export const $canIndent = (blocks: BlockNode[]) =>
  blocks.length > 0 && blocks.every($isListItemNode);

/** Nests list items under the item above, or takes them one level out. */
export function indentBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>,
  direction: 'in' | 'out'
): void {
  editBlocks(editor, keys, (blocks) => {
    if (!$canIndent(blocks)) return;
    const holder = $blockHolder(blocks[0]);
    if (!holder) return;
    if (direction === 'out') {
      if ($isListItemNode(holder))
        $moveBlocks(blocks, { target: holder, side: 'after' });
      return;
    }
    const siblings = $heldBlocks(holder);
    const index = siblings.findIndex((block) => block.is(blocks[0]));
    const owner = siblings[index - 1];
    if (!$isListItemNode(owner)) return;
    const last = $heldBlocks(owner).at(-1);
    $moveBlocks(
      blocks,
      last ? { target: last, side: 'after' } : { target: owner, side: 'inside' }
    );
  });
}
