import { roundPercent, smallestImageWidth } from './image-layout.ts';

/** Quarters are what people aim for, and they line images up by themselves. */
const snapPoints = [25, 50, 75, 100];
/** Inside this distance the width is exactly the snap point. */
const HOLD = 6;
/** From here to `HOLD` the image catches up with the pointer again. */
const RELEASE = 16;
/** Smallest width in pixels that a pointer can still grab on both sides. */
export const smallestGrab = 48;

export interface ResizeBounds {
  /** Text width in pixels. */
  column: number;
  /** Smallest width that shows, in pixels. Narrow screens have a floor. */
  floor?: number;
}

export interface ResizeResult {
  percent: number;
  /** Set while the width rests on a quarter. */
  snapped: boolean;
  /** How far the pointer went past the end, in pixels. Negative at the start. */
  beyond: number;
}

export function smallestPercent({ column, floor = 0 }: ResizeBounds): number {
  const pixels = Math.max(
    (column * smallestImageWidth) / 100,
    smallestGrab,
    floor
  );
  return Math.min(100, Math.ceil((pixels / column) * 1000) / 10);
}

/** Targets closer than this would pull the same width two ways. */
export const targetGap = 2 * RELEASE;

/**
 * Pulls a width towards the nearest target. The result never jumps: it rests on
 * the target, then moves a little faster than the pointer until both agree.
 */
export function pullTo(width: number, targets: readonly number[]): number {
  for (const target of targets) {
    const distance = width - target;
    const size = Math.abs(distance);
    if (size >= RELEASE) continue;
    if (size <= HOLD) return target;
    const eased = ((size - HOLD) / (RELEASE - HOLD)) * RELEASE;
    return target + Math.sign(distance) * eased;
  }
  return width;
}

export const pullToSnap = (width: number, column: number): number =>
  pullTo(
    width,
    snapPoints.map((point) => (column * point) / 100)
  );

/** Width under the pointer, in the percent that will be saved. */
export function resizeTo(width: number, bounds: ResizeBounds): ResizeResult {
  const { column } = bounds;
  const smallest = smallestPercent(bounds);
  const start = (smallest * column) / 100;
  const beyond =
    width > column ? width - column : width < start ? width - start : 0;
  const pulled = pullToSnap(Math.min(column, Math.max(start, width)), column);
  const percent = Math.min(
    100,
    Math.max(smallest, roundPercent((pulled / column) * 100))
  );
  return { percent, snapped: snapPoints.includes(percent), beyond };
}

/** Travel of the grip past the end: it follows less and less, up to `limit`. */
export function resist(beyond: number, limit = 10): number {
  const size = Math.abs(beyond);
  return Math.sign(beyond) * limit * (1 - 1 / (size / (limit * 3) + 1));
}

/** Width after a key press on the resize control, or nothing to do. */
export function stepWidth(
  key: string,
  percent: number,
  {
    rtl,
    smallest,
    largest = 100,
  }: { rtl: boolean; smallest: number; largest?: number }
): number | undefined {
  const clamp = (value: number) => Math.min(largest, Math.max(smallest, value));
  const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
  const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === forward || key === 'ArrowUp')
    return clamp(Math.floor(percent) + 1);
  if (key === backward || key === 'ArrowDown')
    return clamp(Math.ceil(percent) - 1);
  if (key === 'PageUp') return clamp(Math.floor(percent / 10) * 10 + 10);
  if (key === 'PageDown') return clamp(Math.ceil(percent / 10) * 10 - 10);
  if (key === 'Home') return smallest;
  if (key === 'End') return largest;
  return undefined;
}

export type ResizeSide = 'start' | 'end';

/**
 * Only the sides that move with the pointer get a control. Dragging the fixed
 * side of an aligned image would push the opposite side the other way.
 */
export function resizeSides(
  align: 'start' | 'center' | 'end' | undefined,
  fillsColumn: boolean
): readonly ResizeSide[] {
  if (align === 'center' || (align === undefined && fillsColumn))
    return ['start', 'end'];
  return align === 'end' ? ['start'] : ['end'];
}
