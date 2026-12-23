import type { NodeKey } from 'lexical';
import { around, type Box, middle } from './block-boxes.ts';
import type { MeasuredBlock } from './block-snapshot.ts';
import { gridGap, isGrid } from './block-spot-grid.ts';
import { type BlockRow, blockRows, listPlace } from './block-spot-list.ts';
import { imageSpot, joinImages } from './block-spot-row.ts';

/**
 * `start` and `end` put the blocks into a column beside the target, or images
 * into the row of an image.
 */
export interface DropPlace {
  target: NodeKey;
  side: 'before' | 'after' | 'inside' | 'start' | 'end';
  /** Paragraphs become list items. */
  join?: boolean;
}

export interface DropSpot {
  place: DropPlace;
  /** Where to draw the line. It is flat, or upright beside a block. */
  line: Box;
}

/** What is being dragged. `lines` are paragraphs, maybe mixed with items. */
export interface DraggedBlocks {
  keys: ReadonlySet<NodeKey>;
  kind: 'items' | 'lines' | 'images' | 'other';
}

export interface DragPoint {
  x: number;
  y: number;
  /** Where the start of the dragged blocks is right now. */
  edge: number;
  /** The pointer may ask for a new column. */
  sides: boolean;
}

/** The part of the document a set of blocks fills. */
interface Level {
  blocks: MeasuredBlock[];
  /** Column, section or quote around the blocks. Null for the document. */
  holder: NodeKey | null;
  sides: boolean;
}

/** Space in px at the edge of a set of columns that belongs to what is around. */
const EDGE = 5;
/** How far left of a block, in px, a column before it starts. */
const BEFORE = 40;
/** Px at the end of a column where another one fits in. */
const BETWEEN = 28;
/** Moving a block this far in, in px, puts it into a quote. */
const INSET = 24;

/** The space between two rows, or nothing when the blocks are there already. */
function gapSpot(
  level: Level,
  rows: BlockRow[],
  index: number,
  point: DragPoint,
  dragged: DraggedBlocks
): DropSpot | null {
  const above = rows[index - 1]?.block.box;
  const below = rows[index]?.block.box;
  const { left, right } = around(level.blocks.map(({ box }) => box));
  if (rows.length === 1 && rows[0].block.kind === 'line' && level.holder) {
    if (rows[0].dragged) return null;
    const { top } = rows[0].block.box;
    return {
      place: { target: level.holder, side: 'inside' },
      line: { top, bottom: top, left, right },
    };
  }
  const found = listPlace(rows, index, point.edge, dragged);
  if (!found) return null;
  const y =
    above && below
      ? middle(above.bottom, below.top)
      : above
        ? above.bottom + EDGE
        : below.top - EDGE;
  const { place, start } = found;
  return { place, line: { top: y, bottom: y, left: start ?? left, right } };
}

/** All blocks of a column are on their way out, so it is about to go. */
const isLeaving = (blocks: MeasuredBlock[], { keys }: DraggedBlocks) =>
  blocks.every(({ key }) => keys.has(key));

/** How much of the end of a block, in px, stands for the space beside it. */
function endZone(block: MeasuredBlock, box: Box, y: number): number {
  if (block.kind === 'columns') return block.hasRoom ? BETWEEN : -EDGE;
  // What is in a section has an end of its own.
  if (block.kind === 'section' && block.inner.length > 0 && y > block.head)
    return 0;
  return Math.min(120, (box.right - box.left) / 5);
}

/** Beside a block, which makes columns. Undefined when the pointer is not there. */
function sideSpot(
  level: Level,
  { block }: BlockRow,
  point: DragPoint,
  dragged: DraggedBlocks
): DropSpot | null | undefined {
  if (!level.sides) return undefined;
  const { kind, list, lanes, hasRoom } = block;
  const box = list
    ? around(level.blocks.flatMap((b) => (b.list === list ? [b.box] : [])))
    : block.box;
  const isStart = point.x < box.left - BEFORE;
  if (!isStart && point.x < box.right - endZone(block, box, point.y))
    return undefined;
  const side = isStart ? 'start' : 'end';
  const x = isStart ? box.left - EDGE : box.right + EDGE;
  const line = { top: box.top, bottom: box.bottom, left: x, right: x };
  if (kind !== 'columns')
    return { place: { target: list ?? block.key, side }, line };
  const lane = isStart ? lanes[0] : lanes[lanes.length - 1];
  if (!hasRoom || isLeaving(lane.blocks, dragged)) return null;
  return { place: { target: lane.key, side }, line };
}

function columnSpot(
  level: Level,
  { lanes, box, hasRoom }: MeasuredBlock,
  point: DragPoint,
  dragged: DraggedBlocks
): DropSpot | null {
  const isStacked = lanes[1].box.top >= lanes[0].box.bottom - 1;
  const ends = lanes.map((lane, index) => {
    const next = lanes[index + 1]?.box;
    if (!next) return Number.POSITIVE_INFINITY;
    return isStacked
      ? middle(lane.box.bottom, next.top)
      : middle(lane.box.right, next.left);
  });
  const at = isStacked ? point.y : point.x;
  const index = ends.findIndex((end) => at <= end);
  const [lane, next] = [lanes[index], lanes[index + 1]];
  const isBetween = point.x > lane.box.right - BETWEEN;
  if (level.sides && hasRoom && next && !isStacked && isBetween) {
    if (isLeaving(lane.blocks, dragged) || isLeaving(next.blocks, dragged))
      return null;
    const x = ends[index];
    return {
      place: { target: lane.key, side: 'end' },
      line: { top: box.top, bottom: box.bottom, left: x, right: x },
    };
  }
  return spotIn(
    { blocks: lane.blocks, holder: lane.key, sides: false },
    point,
    dragged
  );
}

/** Into a section or a quote. Undefined when the pointer is at its edge. */
function insideSpot(
  level: Level,
  { box, head, inner, kind, key }: MeasuredBlock,
  point: DragPoint,
  dragged: DraggedBlocks
): DropSpot | null | undefined {
  const last = inner.at(-1);
  if (last) {
    const top = kind === 'quote' ? box.top - 1 : middle(box.top, head);
    const lowest = around([last.box, ...last.inner.map((b) => b.box)]).bottom;
    if (point.y < top || point.y > middle(lowest, box.bottom) + 1)
      return undefined;
    const sides = level.sides && kind === 'section';
    return spotIn({ blocks: inner, holder: key, sides }, point, dragged);
  }
  // A closed section takes blocks in the middle, a quote when they are moved in.
  const third = (box.bottom - box.top) / 3;
  const isIn =
    kind === 'section'
      ? point.y > box.top + third && point.y < box.bottom - third
      : point.y > middle(box.top, box.bottom) && point.edge > box.left + INSET;
  if (!isIn) return undefined;
  const line = {
    top: box.bottom - EDGE / 2,
    bottom: box.bottom - EDGE / 2,
    left: box.left + INSET,
    right: box.right,
  };
  return { place: { target: key, side: 'inside' }, line };
}

function spotIn(
  level: Level,
  point: DragPoint,
  dragged: DraggedBlocks
): DropSpot | null {
  const blocks = joinImages(level.blocks, dragged.keys);
  const rows = blockRows(blocks, dragged.keys);
  if (level.holder && isGrid(blocks)) {
    const { index, line } = gridGap(blocks, point, EDGE);
    const spot = listPlace(rows, index, point.edge, dragged);
    return spot && { place: spot.place, line };
  }
  const found = rows.findIndex(({ block }) => point.y < block.box.bottom);
  const index = found === -1 ? rows.length : found;
  const row = rows[index];
  const gap = (at: number) => gapSpot(level, rows, at, point, dragged);
  if (!row || row.dragged || point.y < row.block.box.top) return gap(index);

  const { block } = row;
  const beside = imageSpot(block, point, dragged);
  if (beside !== undefined) return beside;
  const side = block.images ? undefined : sideSpot(level, row, point, dragged);
  if (side !== undefined) return side;
  const { top, bottom } = block.box;
  if (block.kind === 'columns') {
    if (point.y > top + EDGE && point.y < bottom - EDGE)
      return columnSpot(level, block, point, dragged);
  } else if (block.kind === 'section' || block.kind === 'quote') {
    const inside = insideSpot(level, block, point, dragged);
    if (inside !== undefined) return inside;
  }
  return gap(point.y < middle(top, bottom) ? index : index + 1);
}

/**
 * Where blocks go when they are dropped at `point`. Null when they would stay
 * where they are. Works on boxes that run from the start to the end of a line,
 * so a document written from right to left is mirrored first.
 */
export function findDropSpot(
  blocks: MeasuredBlock[],
  point: DragPoint,
  dragged: DraggedBlocks
): DropSpot | null {
  if (blocks.length === 0) return null;
  return spotIn({ blocks, holder: null, sides: point.sides }, point, dragged);
}
