import type { Box } from './block-boxes.ts';
import type { MeasuredBlock } from './block-snapshot.ts';

/** Blocks beside each other, such as pictures in a grid. */
export const isGrid = (blocks: MeasuredBlock[]): boolean =>
  blocks.some(({ box }, index) => {
    const before = blocks[index - 1]?.box;
    return before !== undefined && box.top < before.bottom - 1;
  });

/** Px between a point and the nearest edge of a stretch. */
const distance = (at: number, from: number, to: number) =>
  Math.max(from - at, at - to, 0);

/** Which of the blocks the pointer is at: first the row, then the place in it. */
function nearest(blocks: MeasuredBlock[], x: number, y: number): number {
  const rowOf = ({ box }: MeasuredBlock) => distance(y, box.top, box.bottom);
  const row = Math.min(...blocks.map(rowOf));
  const across = blocks.map((block) =>
    rowOf(block) > row
      ? Number.POSITIVE_INFINITY
      : distance(x, block.box.left, block.box.right)
  );
  return across.indexOf(Math.min(...across));
}

/**
 * Between which two blocks of a grid the pointer is, and the upright line
 * there: beside the block it is over, halfway to its neighbor in the row.
 */
export function gridGap(
  blocks: MeasuredBlock[],
  { x, y }: { x: number; y: number },
  edge: number
): { index: number; line: Box } {
  const at = nearest(blocks, x, y);
  const { box } = blocks[at];
  const isAfter = x > (box.left + box.right) / 2;
  const next = blocks[isAfter ? at + 1 : at - 1]?.box;
  const own = isAfter ? box.right : box.left;
  const isBeside =
    next !== undefined && next.top < box.bottom && next.bottom > box.top;
  const other = isAfter ? next?.left : next?.right;
  const middle =
    isBeside && other !== undefined
      ? (own + other) / 2
      : own + (isAfter ? edge : -edge);
  return {
    index: isAfter ? at + 1 : at,
    line: { top: box.top, bottom: box.bottom, left: middle, right: middle },
  };
}
