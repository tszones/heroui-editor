import type { NodeKey } from 'lexical';
import { around, middle } from './block-boxes.ts';
import type { MeasuredBlock } from './block-snapshot.ts';
import type { DraggedBlocks, DragPoint, DropSpot } from './block-spot.ts';
import { mostInRow } from './image-row-math.ts';

/** Px at the top and the bottom of a row that stand for above and below. */
const EDGE = 5;
/** How far into a single image, from either side, beside it starts. */
const BESIDE = 0.3;

/**
 * Images on one line count as one block. When all of them are dragged they stay
 * apart, like any other blocks on their way out.
 */
export function joinImages(
  blocks: MeasuredBlock[],
  keys: ReadonlySet<NodeKey>
): MeasuredBlock[] {
  const lines = new Map<NodeKey, MeasuredBlock[]>();
  for (const block of blocks) {
    const line = block.image?.line ?? block.key;
    lines.set(line, [...(lines.get(line) ?? []), block]);
  }
  return [...lines.values()].flatMap((images) => {
    const stays = images.find(({ key }) => !keys.has(key));
    if (images.length < 2 || !stays) return images;
    return [{ ...stays, box: around(images.map(({ box }) => box)), images }];
  });
}

/** Beside an image. Undefined when the pointer is not there or it has no room. */
export function imageSpot(
  block: MeasuredBlock,
  point: DragPoint,
  { keys, kind }: DraggedBlocks
): DropSpot | null | undefined {
  if (kind !== 'images' || !block.image) return undefined;
  const { top, bottom } = block.box;
  if (point.y < top + EDGE || point.y > bottom - EDGE) return undefined;
  const images = block.images ?? [block];
  const isAlone = images.length === 1;
  const own = images.filter(({ key }) => keys.has(key));
  if (images.length + keys.size - own.length > mostInRow) return undefined;

  const boxes = images.map(({ image, box }) => image?.picture ?? box);
  const found = boxes.findLastIndex((box) => box.left <= point.x);
  const index = Math.max(0, found);
  const { left, right } = boxes[index];
  const part = (point.x - left) / (right - left);
  if (isAlone && !point.sides) return undefined;
  if (isAlone && part > BESIDE && part < 1 - BESIDE) return undefined;

  const to = index + (part < 0.5 ? 0 : 1);
  const stays = ({ key }: MeasuredBlock) => !keys.has(key);
  const order = [
    ...images.slice(0, to).filter(stays),
    ...own,
    ...images.slice(to).filter(stays),
  ];
  const isSame = order.every((image, at) => image === images[at]);
  if (own.length === keys.size && isSame) return null;
  const before: MeasuredBlock | undefined = images[to - 1];
  const after: MeasuredBlock | undefined = images[to];
  const x =
    before && after
      ? middle(boxes[to - 1].right, boxes[to].left)
      : before
        ? right + EDGE
        : left - EDGE;
  const line = { top, bottom, left: x, right: x };
  if (after && stays(after))
    return { place: { target: after.key, side: 'start' }, line };
  return before && stays(before)
    ? { place: { target: before.key, side: 'end' }, line }
    : null;
}
