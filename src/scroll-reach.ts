import { forgetBars, withKnownBars } from './pinned-bars.ts';
import { isTouchScreen } from './platform.ts';
import { windowBottom } from './window-area.ts';

/** How much of the container the lower edge of the window leaves to see. */
function shownPart(container: HTMLElement): number {
  const { top, height } = container.getBoundingClientRect();
  return Math.min(height, Math.max(0, windowBottom() - top));
}

/** `at-rest` waits for the page to stop, because placing a panel is slow. */
export type Reach = boolean | 'at-rest';

/**
 * Tells whether a scroll can change the place of a panel. A page can hold
 * dozens of editors, so those it does not concern must not measure anything.
 * A panel inside a container moves along with it when the page scrolls. Only
 * on a touch screen it also rests on the lower edge of the window.
 */
export function watchReach(container: () => HTMLElement | null) {
  let shown = -1;
  return ({ type, target }: Event): Reach => {
    const box = container();
    if (type !== 'scroll' || !box) return true;
    // The view that slides over the page is no node.
    if (target instanceof Node && box.contains(target)) return true;
    if (!isTouchScreen()) return false;
    const before = shown;
    shown = shownPart(box);
    return shown !== before && 'at-rest';
  };
}

/** Whether any part of an element is within the height of the window. */
export function isOnScreen(element: Element | null): boolean {
  if (!element) return false;
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}

/** Longer than a frame takes on a slow phone, shorter than a pause. */
const REST = 300;

interface Follower {
  root: () => HTMLElement | null;
  /** Whether this scroll can move anything. Runs for every scroll event. */
  isMovedBy: (event: Event) => Reach;
  /** Once per event that moves it, and once more when the page rests. */
  follow: () => void;
  signal: AbortSignal;
}

/** Follows the page, or any box in it, while it scrolls. */
export function followScroll({ root, isMovedBy, follow, signal }: Follower) {
  let rest: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    // A header may have come in or left while the page was moving.
    forgetBars(root());
    follow();
  };
  const scroll = (event: Event) => {
    const reach = isMovedBy(event);
    if (!reach) return;
    if (reach !== 'at-rest') follow();
    clearTimeout(rest);
    rest = setTimeout(settle, REST);
  };
  window.addEventListener('scroll', scroll, {
    signal,
    capture: true,
    passive: true,
  });
  signal.addEventListener('abort', () => clearTimeout(rest));
}

/** Runs once in the next frame, however often it is asked for. */
export function onNextFrame(place: () => void) {
  let frame = 0;
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      withKnownBars(place);
    });
  };
  const cancel = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  return { schedule, cancel };
}
