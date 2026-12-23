/** How footnotes look: a column at the end, or beside the text. */
export type FootnoteLook = 'end' | 'side';

export const isFootnoteLook = (value: unknown): value is FootnoteLook =>
  value === 'end' || value === 'side';

/** Reads the setting saved under `$` on the root node. */
export function footnoteLookOf(state: unknown): FootnoteLook {
  if (typeof state !== 'object' || state === null) return 'end';
  const value = (state as { footnoteLook?: unknown }).footnoteLook;
  return isFootnoteLook(value) ? value : 'end';
}
