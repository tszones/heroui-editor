import type { LexicalNode } from 'lexical';
import type { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { type RowPlace, rowAround, rowPlace } from './image-row-math.ts';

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

export function $clearShare(image: ImageNode): void {
  if (image.getImage().rowShare !== undefined)
    image.setImage({ rowShare: undefined });
}
