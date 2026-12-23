/** Free space before the text, so a selection can start right beside it. */
export const CLEAR = 4;

export const startMargin = (root: HTMLElement): number =>
  Number.parseFloat(getComputedStyle(root).paddingInlineStart) || 0;

/** The last pixels before the text. A drag from there selects the text. */
export function isAtTextStart(root: HTMLElement, x: number): boolean {
  const { left, right } = root.getBoundingClientRect();
  const rtl = getComputedStyle(root).direction === 'rtl';
  const before = startMargin(root) - (rtl ? right - x : x - left);
  return before > 0 && before <= CLEAR;
}
