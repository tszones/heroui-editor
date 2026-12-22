import type { NodeKey } from 'lexical';
import type { MeasuredBlock } from './block-snapshot.ts';
import type { DraggedBlocks, DropPlace } from './block-spot.ts';

/** One line of blocks. Nested list items are rows of their own. */
export interface BlockRow {
  block: MeasuredBlock;
  /** The items around the block, from the outside in, and the block itself. */
  path: MeasuredBlock[];
  dragged: boolean;
}

/** Px between two levels of a list. */
const INDENT = 20;

export function blockRows(
  blocks: MeasuredBlock[],
  keys: ReadonlySet<NodeKey>,
  outer?: BlockRow
): BlockRow[] {
  return blocks.flatMap((block) => {
    const row: BlockRow = {
      block,
      path: [...(outer?.path ?? []), block],
      dragged: outer?.dragged || keys.has(block.key),
    };
    if (block.kind !== 'item') return [row];
    return [row, ...blockRows(block.inner, keys, row)];
  });
}

interface FoundPlace {
  place: DropPlace;
  /** Where the line starts, when the blocks land in a list. */
  start?: number;
}

/** The level of a list whose start is closest to the dragged item. */
function levelAt(row: BlockRow, edge: number): number {
  const starts = row.path.map(({ box }) => box.left);
  starts.push(row.block.box.left + INDENT);
  const distances = starts.map((start) => Math.abs(start - edge));
  return distances.indexOf(Math.min(...distances));
}

function itemPlace(
  above: BlockRow,
  below: BlockRow | undefined,
  edge: number
): FoundPlace & { level: number } {
  const follows = below?.block.list === above.block.list ? below : undefined;
  const lowest = follows ? follows.path.length - 1 : 0;
  const level = Math.max(lowest, levelAt(above, edge));
  const nested = level === above.path.length;
  const outer = above.path[level] ?? above.block;
  const start = outer.box.left + (nested ? INDENT : 0);
  if (follows && level === lowest) {
    const target = follows.block.key;
    return { place: { target, side: 'before' }, level, start };
  }
  const side = nested ? 'inside' : 'after';
  return { place: { target: outer.key, side }, level, start };
}

/**
 * The place between two rows. The blocks that are being dragged do not count
 * as neighbors. Null when they are there already.
 */
export function listPlace(
  rows: BlockRow[],
  index: number,
  edge: number,
  { keys, kind }: DraggedBlocks
): FoundPlace | null {
  let from = index;
  while (from > 0 && rows[from - 1].dragged) from--;
  let to = index;
  while (to < rows.length && rows[to].dragged) to++;
  const above: BlockRow | undefined = rows[from - 1];
  const below: BlockRow | undefined = rows[to];
  if (!above && !below) return null;

  const here = rows.slice(from, to).filter(({ block }) => keys.has(block.key));
  const isHere = here.length === keys.size;
  if (above?.block.kind === 'item' && kind === 'items') {
    const found = itemPlace(above, below, edge);
    const isSame = isHere && here[0].path.length - 1 === found.level;
    return isSame ? null : found;
  }
  if (isHere) return null;
  const joins = kind === 'items' && below?.block.kind === 'item';
  if (!above || joins)
    return {
      place: { target: below.block.key, side: 'before' },
      start: joins ? below.block.box.left : undefined,
    };
  const isInList = above.block.list && above.block.list === below?.block.list;
  if (!isInList) return { place: { target: above.path[0].key, side: 'after' } };
  const start = below.block.box.left;
  const place: DropPlace = { target: below.block.key, side: 'before' };
  if (kind === 'lines') return { place: { ...place, join: true }, start };
  return { place };
}
