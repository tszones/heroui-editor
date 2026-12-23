import { pullTo, smallestGrab, targetGap } from './image-resize-math.ts';
import {
  type RowImage,
  ratioOf,
  rowShares,
  smallestShare,
} from './image-row-math.ts';
import { savedShares } from './image-row-sizes.ts';

/** Two neighbors of a row and the line between them. */
export interface RowPair {
  images: readonly RowImage[];
  /** The one before the line. */
  before: number;
  /** Width of all pictures of the row together, in pixels. */
  space: number;
}

/** Shares are saved with one decimal of a percent. */
const ROUNDING = 0.0011;

export interface RowSplit {
  /** Percents to save, or nothing when all pictures are equally high. */
  saved: number[] | undefined;
  /** Exactly what those percents show. */
  shares: number[];
}

/** Smallest and largest share of the picture before the line. */
export function pairLimits({ images, before, space }: RowPair) {
  const shares = rowShares(images);
  const both = shares[before] + shares[before + 1];
  const least = Math.min(
    both / 2,
    Math.max(smallestShare, smallestGrab / space)
  );
  return { both, least, most: both - least };
}

/** The pair shares its part of the row anew. The other pictures stay. */
export function splitPair(
  { images, before }: Pick<RowPair, 'images' | 'before'>,
  share: number
): RowSplit {
  const shares = rowShares(images);
  shares[before + 1] += shares[before] - share;
  shares[before] = share;
  const plain = images.map(({ width, height }) => ({ width, height }));
  const level = rowShares(plain);
  if (shares.every((value, i) => Math.abs(value - level[i]) < ROUNDING))
    return { saved: undefined, shares: level };
  const saved = savedShares(shares);
  const shown = plain.map((image, i) => ({ ...image, rowShare: saved[i] }));
  return { saved, shares: rowShares(shown) };
}

/**
 * Moves the line. It rests where both pictures are equally high, and where they
 * are equally wide.
 */
export function dragPair(
  pair: RowPair,
  pixels: number
): RowSplit & { snapped: boolean; beyond: number } {
  const { images, before, space } = pair;
  const { both, least, most } = pairLimits(pair);
  const [first, second] = [
    ratioOf(images[before]),
    ratioOf(images[before + 1]),
  ];
  const level = Math.min(
    most,
    Math.max(least, (both * first) / (first + second))
  );
  const targets = [level, both / 2].map((share) => share * space);
  if (Math.abs(targets[0] - targets[1]) < targetGap) targets.pop();
  const wanted = rowShares(images)[before] * space + pixels;
  const width = Math.min(most * space, Math.max(least * space, wanted));
  const pulled = pullTo(width, targets);
  return {
    ...splitPair(pair, pulled / space),
    snapped: targets.includes(pulled),
    beyond: wanted - width,
  };
}
