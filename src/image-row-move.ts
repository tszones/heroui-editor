import type { BlockPlace } from './block-place.ts';
import type { BlockNode } from './block-tree.ts';
import type { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { $rowOf, $splitRow } from './image-row.ts';
import { $joinRow } from './image-row-arrange.ts';
import { mostInRow } from './image-row-math.ts';

const has = (images: readonly BlockNode[], image: BlockNode) =>
  images.some((one) => one.is(image));

/** The images that `blocks` would stand beside, or null without room. */
export function $rowBeside(
  blocks: readonly BlockNode[],
  target: unknown
): ImageNode[] | null {
  if (!$isImageNode(target as BlockNode)) return null;
  const row = $rowOf(target as ImageNode);
  const added = blocks.filter((block) => !has(row, block));
  return blocks.every($isImageNode) && row.length + added.length <= mostInRow
    ? row
    : null;
}

function $leaveRows(images: readonly ImageNode[]): void {
  const left = new Set<string>();
  for (const image of images) {
    if (left.has(image.getKey())) continue;
    const row = $rowOf(image);
    for (const member of row) left.add(member.getKey());
    if (row.length > 1) $splitRow(row, (member) => has(images, member));
  }
}

/** The same place, along the row when the image and the target share one. */
export function $alongRow(
  blocks: readonly BlockNode[],
  place: BlockPlace | null
): BlockPlace | null {
  const target = place?.target;
  if (!place || !$isImageNode(target)) return place;
  const row = $rowOf(target);
  return blocks.every((block) => has(row, block))
    ? { ...place, beside: true }
    : place;
}

/**
 * Keeps rows of images whole while blocks move. Other blocks go above or below
 * a row, never in the middle. Images go there too, unless `beside` puts them
 * into it.
 */
export function $placeAroundRows(
  blocks: readonly BlockNode[],
  place: BlockPlace,
  $place: (place: BlockPlace) => BlockNode[]
): BlockNode[] {
  const { target, side, beside } = place;
  const images = blocks.filter($isImageNode);
  const row = $isImageNode(target) && side !== 'inside' ? $rowOf(target) : [];
  const stays = row.filter((member) => !has(images, member));
  if (beside) {
    const added = images.filter((image) => !has(row, image));
    $leaveRows(added);
    const placed = $place(place);
    $joinRow([...row, ...added], { equallyHigh: added.length > 0 });
    return placed;
  }
  $leaveRows(images);
  const edge = side === 'before' ? stays[0] : stays.at(-1);
  return $place(edge ? { ...place, target: edge } : place);
}

/** A copy of an image joins its row while that has room. */
export function $copyAroundRows(
  blocks: readonly BlockNode[],
  $copy: (place: BlockPlace) => BlockNode[]
): BlockNode[] {
  const last = blocks[blocks.length - 1];
  const row = $isImageNode(last) ? $rowOf(last) : [];
  const joins =
    blocks.length < row.length &&
    blocks.length + row.length <= mostInRow &&
    blocks.every((block) => has(row, block));
  const target = joins ? last : (row.at(-1) ?? last);
  const copies = $copy({ target, side: 'after' });
  if (joins)
    $joinRow([...row, ...copies.filter($isImageNode)], { equallyHigh: true });
  for (const [index, block] of joins ? [] : blocks.entries()) {
    const copy = copies[index];
    if (!$isImageNode(block) || !$isImageNode(copy)) continue;
    if (index === 0 || !blocks[index - 1].is(block.getPreviousSibling()))
      copy.setImage({ row: undefined });
  }
  return copies;
}
