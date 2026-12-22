import { roundPercent } from './image-layout.ts';

/** More pictures than this in a row are too small to look at. */
export const mostInRow = 4;
/** Until a file has been measured. */
const usualRatio = 4 / 3;
/** A tall picture beside a panorama still gets this part of the row. */
export const smallestShare = 0.08;

export interface RowImage {
  width?: number;
  height?: number;
  rowShare?: number;
}

/** Where an image stands in its row. */
export interface RowPlace {
  index: number;
  count: number;
  /** Part of the row, from 0 to 1. The parts of a row add up to 1. */
  share: number;
}

export const ratioOf = ({ width, height }: RowImage): number =>
  width && height ? width / height : usualRatio;

/** Divides pictures into rows as evenly as possible: 5 become 3 and 2. */
export function rowSizes(count: number): number[] {
  const rows = Math.ceil(count / mostInRow);
  return Array.from({ length: rows }, (_, row) =>
    Math.ceil((count - row) / rows)
  );
}

/** Pictures without a share get the same height as their neighbors. */
export function rowShares(images: readonly RowImage[]): number[] {
  const isSet = images.every(({ rowShare }) => rowShare !== undefined);
  const parts = images.map((image) =>
    isSet ? (image.rowShare ?? 1) : ratioOf(image)
  );
  const total = parts.reduce((sum, part) => sum + part, 0);
  const least = Math.min(smallestShare, 1 / images.length);
  const small = parts.map((part) => part / total < least);
  const rest = 1 - least * small.filter(Boolean).length;
  const large = parts.reduce((sum, part, i) => sum + (small[i] ? 0 : part), 0);
  return parts.map((part, i) => (small[i] ? least : (part / large) * rest));
}

export function rowPlace(
  row: readonly RowImage[],
  index: number
): RowPlace | undefined {
  if (row.length < 2) return undefined;
  return { index, count: row.length, share: rowShares(row)[index] };
}

/** Shares as they are saved: percents with one decimal that add up to 100. */
export function savedShares(shares: readonly number[]): number[] {
  const percents = shares.map((share) => roundPercent(share * 100));
  const others = percents.slice(1).reduce((sum, value) => sum + value, 0);
  return [roundPercent(100 - others), ...percents.slice(1)];
}

/**
 * The images beside `item`, first to last. A document from elsewhere can hold a
 * longer row: every fourth image ends one, wherever the search starts.
 */
export function rowAround<Item>(
  item: Item,
  walk: {
    /** The image right before or after, or nothing for any other block. */
    before: (item: Item) => Item | null;
    after: (item: Item) => Item | null;
    isBeside: (item: Item) => boolean;
  }
): Item[] {
  const row = [item];
  while (walk.isBeside(row[0])) {
    const before = walk.before(row[0]);
    if (before === null) break;
    row.unshift(before);
  }
  const start = row.length - 1 - ((row.length - 1) % mostInRow);
  row.splice(0, start);
  let next = walk.after(item);
  while (next !== null && row.length < mostInRow && walk.isBeside(next)) {
    row.push(next);
    next = walk.after(next);
  }
  return row;
}
