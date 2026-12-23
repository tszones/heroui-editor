import { $isListItemNode } from '@lexical/list';
import type { LexicalEditor, NodeKey } from 'lexical';
import { $blockHolder } from './block-around.ts';
import { $keepSelection } from './block-caret.ts';
import { $moveBlocks, editBlocks } from './block-edit.ts';
import type { BlockPlace } from './block-place.ts';
import { $heldBlocks, type BlockNode } from './block-tree.ts';

/** True when Tab has something to do: only list items can be nested. */
export const $canIndent = (blocks: BlockNode[]) =>
  blocks.length > 0 && blocks.every($isListItemNode);

/** One level out. The items below it go under it, so the order stays. */
function $outdent(block: BlockNode): void {
  const holder = $blockHolder(block);
  if (!$isListItemNode(holder)) return;
  const siblings = $heldBlocks(holder);
  const below = siblings.slice(
    siblings.findIndex((entry) => entry.is(block)) + 1
  );
  $moveBlocks([block], { target: holder, side: 'after' });
  if (below.length > 0) $moveBlocks(below, $lastUnder(block));
}

/** The place below everything that is nested under `owner`. */
function $lastUnder(owner: BlockNode): BlockPlace {
  const last = $heldBlocks(owner).at(-1);
  return last
    ? { target: last, side: 'after' }
    : { target: owner, side: 'inside' };
}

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
        $keepSelection(() => {
          blocks.toReversed().forEach($outdent);
          return blocks;
        });
      return;
    }
    const siblings = $heldBlocks(holder);
    const index = siblings.findIndex((block) => block.is(blocks[0]));
    const owner = siblings[index - 1];
    if (!$isListItemNode(owner)) return;
    $moveBlocks(blocks, $lastUnder(owner));
  });
}
