import type { LexicalNode } from 'lexical';
import type { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import {
  mostInRow,
  type RowPlace,
  rowAround,
  rowPlace,
  rowSizes,
} from './image-row-math.ts';

const $imageOr = (node: LexicalNode | null): ImageNode | null =>
  $isImageNode(node) ? node : null;

/** The images beside this one, first to last. On its own: just the image. */
export function $rowOf(image: ImageNode): ImageNode[] {
  return rowAround(image, {
    before: (node) => $imageOr(node.getPreviousSibling()),
    after: (node) => $imageOr(node.getNextSibling()),
    isBeside: (node) => node.isBeside(),
  });
}

export function $rowPlace(image: ImageNode): RowPlace | undefined {
  const row = $rowOf(image);
  return rowPlace(
    row.map((node) => node.getImage()),
    row.findIndex((node) => node.is(image))
  );
}

/** Puts images that already follow each other in rows of these sizes. */
export function $arrangeRows(
  images: readonly ImageNode[],
  sizes: readonly number[] = [images.length]
): void {
  let start = 0;
  for (const size of sizes) {
    for (const [index, image] of images.slice(start, start + size).entries())
      image.setImage({ row: index > 0 || undefined, rowShare: undefined });
    start += size;
  }
}

/** Several pictures inserted at once stand beside each other. */
export function $arrangeInserted(images: readonly ImageNode[]): void {
  if (images.length > 1) $arrangeRows(images, rowSizes(images.length));
}

/** The row next to an image that still has room for it, if any. */
export function $rowToJoin(image: ImageNode): ImageNode[] | null {
  for (const neighbor of [image.getPreviousSibling(), image.getNextSibling()]) {
    if (!$isImageNode(neighbor)) continue;
    const row = $rowOf(neighbor);
    if (row.length < mostInRow) return row;
  }
  return null;
}

/** Places the image beside its neighbors, or takes the whole row apart. */
export function $toggleRow(image: ImageNode): void {
  const row = $rowOf(image);
  if (row.length > 1) {
    for (const member of row)
      member.setImage({ row: undefined, rowShare: undefined });
    return;
  }
  const join = $rowToJoin(image);
  if (!join) return;
  const isAfter = join.some((member) => member.isBefore(image));
  $arrangeRows(isAfter ? [...join, image] : [image, ...join]);
}

/** Images that leave a row and those that stay each start one of their own. */
export function $splitRow(
  row: readonly ImageNode[],
  leaves: (image: ImageNode) => boolean
): void {
  for (const part of [row.filter(leaves), row.filter((one) => !leaves(one))]) {
    const [first, ...rest] = part;
    if (first?.isBeside()) first.setImage({ row: undefined });
    if (first && rest.length === 0) $clearShare(first);
  }
}

function $clearShare(image: ImageNode): void {
  if (image.getImage().rowShare !== undefined)
    image.setImage({ rowShare: undefined });
}

/** Makes one row of images that follow each other by now, in any order. */
export function $joinRow(
  images: readonly ImageNode[],
  { equallyHigh }: { equallyHigh: boolean }
): void {
  const [first] = images;
  const places = new Map(
    first
      ?.getParentOrThrow()
      .getChildrenKeys()
      .map((key, index) => [key, index])
  );
  const placeOf = (image: ImageNode) => places.get(image.getKey()) ?? 0;
  const row = [...images].sort((a, b) => placeOf(a) - placeOf(b));
  for (const [index, image] of row.entries()) {
    if (image.isBeside() !== index > 0)
      image.setImage({ row: index > 0 || undefined });
    if (equallyHigh) $clearShare(image);
  }
}

/** Percents, first to last. Nothing makes the pictures equally high again. */
export function $setRowShares(
  row: readonly ImageNode[],
  percents: readonly number[] | undefined
): void {
  for (const [index, image] of row.entries())
    image.setImage({ rowShare: percents?.[index] });
}
