import { CLEAR, startMargin } from './text-start.ts';

/** Where the handle of a block goes, inside the scroll container. */
export interface HandlePlace {
  top: number;
  start: number;
  /** Px. Narrower between two items of a row. */
  width: number;
  /** On the block itself, because there is no room beside it. */
  isInside?: boolean;
}

/** Side of the handle button, in px. Blocks inside others get a smaller one. */
export const handleSize = { document: 28, nested: 24 };
/** Px in which the dots of the handle still fit. */
const NARROWEST = 12;
/** The same in a narrow margin of the page, where it can stick out a little. */
const NARROW_MARGIN = 8;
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

/** The icon of a callout, for the line right beside it. */
function iconBeside(element: HTMLElement): Element | null {
  const body = element.parentElement;
  return !element.previousElementSibling &&
    body?.hasAttribute('data-callout-body')
    ? (body.previousElementSibling?.querySelector('svg') ?? null)
    : null;
}

/** Px to the item before this one in a row, or null when there is none. */
function roomBeside(element: HTMLElement, rtl: boolean): number | null {
  const before = (
    element.previousElementSibling ?? iconBeside(element)
  )?.getBoundingClientRect();
  if (!before || element.tagName === 'LI') return null;
  const own = element.getBoundingClientRect();
  if (before.top >= own.bottom || before.bottom <= own.top) return null;
  return Math.max(0, rtl ? before.left - own.right : own.left - before.right);
}

/**
 * Handles of the document line up in its margin. The handle of a block inside
 * a column, a quote or another item sits right beside that block.
 */
export function placeHandle(
  element: HTMLElement,
  root: HTMLElement,
  container: HTMLElement,
  { nested, onPicture }: { nested: boolean; onPicture?: boolean }
): HandlePlace {
  const frame = container.getBoundingClientRect();
  const rtl = getComputedStyle(root).direction === 'rtl';
  const size = nested ? handleSize.nested : handleSize.document;
  const top = firstLine(element) - size / 2 - frame.top + container.scrollTop;
  const edge = nested
    ? startEdge(element, rtl)
    : root.getBoundingClientRect()[rtl ? 'right' : 'left'];
  const start = rtl ? frame.right - edge : edge - frame.left;
  if (!nested) {
    const margin = startMargin(root) - CLEAR;
    const width = Math.min(size, Math.max(NARROW_MARGIN, margin));
    const inMargin = Math.max(0, start + Math.min(0, margin - width));
    return { top, start: inMargin, width };
  }
  // The handle of a picture beside another sits in its corner.
  if (onPicture) return { top: top + 6, start: start + 8, width: size };
  const room = roomBeside(element, rtl);
  if (room === null || room >= size)
    return { top, start: start - size, width: size };
  // The handle must not cover the item before.
  if (room >= NARROWEST) return { top, start: start - room, width: room };
  return { top, start: start + 4, width: size, isInside: true };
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
