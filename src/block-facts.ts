import type { LexicalEditor, NodeKey } from 'lexical';
import { $stepPlace } from './block-edit.ts';
import { $paintableText } from './block-paint.ts';
import { $readBlockPaint, type BlockPaint } from './block-paint-commands.ts';
import { $blocksByKey } from './block-tree.ts';
import { $blockTypeOf, $isConvertible } from './block-type-of.ts';
import type { BlockType } from './blocks.ts';

/** What can be done with the chosen blocks. */
export interface BlockFacts {
  count: number;
  /** Type shared by the blocks that hold text, or null when they differ. */
  type: BlockType | null;
  canConvert: boolean;
  canPaint: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  paint: Required<BlockPaint>;
}

export function readBlockFacts(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): BlockFacts {
  return editor.getEditorState().read(() => {
    const blocks = $blocksByKey(keys);
    const texts = blocks.filter($isConvertible);
    const types = new Set(texts.map($blockTypeOf));
    const some = blocks.length > 0;
    return {
      count: blocks.length,
      type: types.size === 1 ? [...types][0] : null,
      canConvert: texts.length > 0,
      canPaint: $paintableText(blocks).length > 0,
      canMoveUp: some && $stepPlace(blocks, 'up') !== null,
      canMoveDown: some && $stepPlace(blocks, 'down') !== null,
      paint: $readBlockPaint(blocks),
    };
  });
}
