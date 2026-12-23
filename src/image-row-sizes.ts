import { roundPercent } from './image-layout.ts';
import { mostInRow } from './image-row-math.ts';

/** Divides pictures into rows as evenly as possible: 5 become 3 and 2. */
export function rowSizes(count: number): number[] {
  const rows = Math.ceil(count / mostInRow);
  return Array.from({ length: rows }, (_, row) =>
    Math.ceil((count - row) / rows)
  );
}

/** Shares as they are saved: percents with one decimal that add up to 100. */
export function savedShares(shares: readonly number[]): number[] {
  const percents = shares.map((share) => roundPercent(share * 100));
  const others = percents.slice(1).reduce((sum, value) => sum + value, 0);
  return [roundPercent(100 - others), ...percents.slice(1)];
}
