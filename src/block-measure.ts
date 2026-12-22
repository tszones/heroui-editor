/** Where the handle of a block goes, inside the scroll container. */
export interface HandlePlace {
  top: number;
  start: number;
}

/** Side of the handle button, in px. Blocks inside others get a smaller one. */
export const handleSize = { document: 28, nested: 22 };
const GAP = 2;
/** A code block keeps its handle beside the header, not beside the code. */
const TALLEST_PADDING = 14;

/** Middle of the first line of a block. */
function firstLine(element: HTMLElement): number {
  const line =
    element.querySelector<HTMLElement>(
      ':scope > [data-split-lane] > *, :scope th > *, :scope td > *'
    ) ?? element;
  const rect = line.getBoundingClientRect();
  const style = getComputedStyle(line);
  const padding = Math.min(
    TALLEST_PADDING,
    Number.parseFloat(style.paddingTop) || 0
  );
  const height = Number.parseFloat(style.lineHeight) || rect.height;
  return rect.top + padding + Math.min(height, rect.height) / 2;
}

/** The edge a handle sits against. List markers stay visible. */
function startEdge(element: HTMLElement, rtl: boolean): number {
  const list = element.closest('ul, ol');
  const box = (
    element.tagName === 'LI' && list ? list : element
  ).getBoundingClientRect();
  return rtl ? box.right : box.left;
}

/**
 * Handles of the document line up in its margin. The handle of a block inside
 * a column, a quote or another item sits right beside that block.
 */
export function placeHandle(
  element: HTMLElement,
  root: HTMLElement,
  container: HTMLElement,
  nested: boolean
): HandlePlace {
  const frame = container.getBoundingClientRect();
  const rtl = getComputedStyle(root).direction === 'rtl';
  const size = nested ? handleSize.nested : handleSize.document;
  const top = firstLine(element) - size / 2 - frame.top + container.scrollTop;
  const edge = nested
    ? startEdge(element, rtl)
    : root.getBoundingClientRect()[rtl ? 'right' : 'left'];
  const start = rtl ? frame.right - edge : edge - frame.left;
  return { top, start: nested ? start - size - GAP : start };
}

/** True between a block and its handle, where another block may lie beneath. */
export function isBesideBlock(
  element: HTMLElement,
  handle: HTMLElement | null,
  { clientX: x, clientY: y }: { clientX: number; clientY: number }
): boolean {
  const block = element.getBoundingClientRect();
  if (!handle || y < block.top || y > block.bottom) return false;
  const button = handle.getBoundingClientRect();
  return (
    x >= Math.min(button.left, block.right) &&
    x <= Math.max(button.right, block.left)
  );
}
