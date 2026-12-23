import type { ImageWidth } from './image-layout.ts';
import { followPointer } from './image-pointer.ts';
import {
  type ResizeBounds,
  type ResizeSide,
  resist,
  resizeTo,
} from './image-resize-math.ts';

export interface ResizeTarget {
  figure: HTMLElement;
  frame: HTMLElement;
}

/** Width between the paddings. */
export function innerWidth(element: Element): number {
  const { paddingLeft, paddingRight } = getComputedStyle(element);
  return (
    element.clientWidth -
    (Number.parseFloat(paddingLeft) || 0) -
    (Number.parseFloat(paddingRight) || 0)
  );
}

/** Text width and the smallest width the shared classes can show. */
export function readBounds({ figure, frame }: ResizeTarget): ResizeBounds {
  const column = innerWidth(figure.parentElement ?? figure);
  const rem = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize
  );
  const least = getComputedStyle(frame).getPropertyValue('--image-floor');
  if (!least) return { column };
  const natural = Number.parseFloat(
    figure.style.getPropertyValue('--image-natural')
  );
  return {
    column,
    floor: Math.min(
      column,
      natural || Infinity,
      Number.parseFloat(least) * rem
    ),
  };
}

/** Width of the picture, or of the box a style draws around it. */
export function shownWidth({ figure, frame }: ResizeTarget): number {
  const boxed = frame.offsetWidth >= innerWidth(figure) - 1;
  return (boxed ? figure : frame).getBoundingClientRect().width;
}

/** The only side that can move when a style lets the text flow around. */
export function floatingSide(figure: HTMLElement): ResizeSide | undefined {
  const { float, direction } = getComputedStyle(figure);
  if (!float || float === 'none') return undefined;
  const end = direction === 'rtl' ? 'left' : 'right';
  return float === 'inline-end' || float === end ? 'start' : 'end';
}

/** Past the end the grip follows the pointer a little. */
export function moveGrip(handle: HTMLElement, beyond?: number): void {
  if (beyond === undefined) handle.style.removeProperty('--grip-x');
  else handle.style.setProperty('--grip-x', `${resist(beyond).toFixed(1)}px`);
}

export interface ImageDrag extends ResizeTarget {
  side: ResizeSide;
  /** Both edges move, so the image grows twice as fast as the pointer. */
  centered: boolean;
  onMove: (percent: number, snapped: boolean) => void;
  /** Called once: with the final width, or nothing when it did not change. */
  onEnd: (width: ImageWidth | undefined) => void;
}

/**
 * Follows one pointer from press to release. Every move writes the exact
 * width that a release would save, so letting go changes nothing on screen.
 * Returns how to give up, for a handle that goes away meanwhile.
 */
export function startImageDrag(
  handle: HTMLElement,
  event: Pick<PointerEvent, 'pointerId' | 'clientX'>,
  drag: ImageDrag
): () => void {
  const { figure, side, centered } = drag;
  const bounds = readBounds(drag);
  const from = shownWidth(drag);
  const rtl = getComputedStyle(figure).direction === 'rtl';
  const outward = (side === 'end') === rtl ? -1 : 1;
  let percent: number | undefined;

  return followPointer(handle, event, {
    onTravel: (pixels) => {
      if (percent === undefined && pixels === 0) return;
      const travel = pixels * outward * (centered ? 2 : 1);
      const next = resizeTo(from + travel, bounds);
      percent = next.percent;
      figure.setAttribute('data-image-width', String(percent));
      if (centered) figure.setAttribute('data-image-align', 'center');
      figure.style.setProperty('--image-width', `${percent}%`);
      moveGrip(handle, (next.beyond / (centered ? 2 : 1)) * outward);
      drag.onMove(percent, next.snapped);
    },
    onEnd: (kept) => {
      moveGrip(handle);
      drag.onEnd(kept ? percent : undefined);
    },
  });
}
