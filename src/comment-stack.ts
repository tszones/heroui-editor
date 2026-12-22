export interface StackItem {
  id: string;
  /** Where the text is. */
  top: number;
  height: number;
}

/**
 * Places cards beside their text without overlap. The active card is exactly
 * level with its text and the others make room; near the end of the document
 * cards move up instead of leaving it.
 */
export function stackCards(
  items: readonly StackItem[],
  activeId: string | null,
  limit: number,
  gap = 8
): Map<string, number> {
  const sorted = [...items].sort((a, b) => a.top - b.top);
  const tops = sorted.map(({ top }) => Math.max(0, top));
  const active = sorted.findIndex(({ id }) => id === activeId);
  const pushDown = (from: number) => {
    for (let i = Math.max(1, from); i < tops.length; i++)
      tops[i] = Math.max(tops[i], tops[i - 1] + sorted[i - 1].height + gap);
  };
  const pullUp = (from: number, below: number) => {
    let bottom = below;
    for (let i = from; i >= 0; i--) {
      tops[i] = Math.min(tops[i], bottom - sorted[i].height);
      bottom = tops[i] - gap;
    }
  };
  if (active > 0) pullUp(active - 1, tops[active] - gap);
  pushDown(active < 0 ? 0 : active + 1);
  if (active < 0) pullUp(tops.length - 1, limit);
  // Cards above the active one may not fit: then everything moves down.
  if (tops[0] < 0) {
    tops[0] = 0;
    pushDown(0);
  }
  return new Map(sorted.map(({ id }, index) => [id, tops[index]]));
}
