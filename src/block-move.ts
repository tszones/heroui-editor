import { $getNodeByKey, type LexicalEditor } from 'lexical';
import { type MoveDirection, moveBlocks, moveBlocksBy } from './block-edit.ts';

export type DropEdge = 'before' | 'after';

/** Moves `sourceKey` before or after `targetKey`. No-op for identical keys. */
export function moveBlock(
  editor: LexicalEditor,
  sourceKey: string,
  targetKey: string,
  edge: DropEdge
): void {
  if (sourceKey === targetKey) return;
  moveBlocks(editor, [sourceKey], () => {
    const target = $getNodeByKey(targetKey);
    return target?.isAttached() ? { target, side: edge } : null;
  });
}

/** Moves a block one step up or down, used by the keyboard handle. */
export function moveBlockBy(
  editor: LexicalEditor,
  key: string,
  direction: MoveDirection
): void {
  moveBlocksBy(editor, [key], direction);
}
