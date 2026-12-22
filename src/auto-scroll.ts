/** Distance from the edge where scrolling starts, in px. */
const ZONE = 56;
/** Speed at the edge itself, in px per second. */
const FASTEST = 1100;

function canScroll(element: HTMLElement): boolean {
  if (element.scrollHeight <= element.clientHeight + 1) return false;
  return /auto|scroll/.test(getComputedStyle(element).overflowY);
}

/** The element that scrolls the content: the container, or the page around it. */
export function scrollerOf(container: HTMLElement): HTMLElement {
  for (
    let element: HTMLElement | null = container;
    element;
    element = element.parentElement
  )
    if (canScroll(element)) return element;
  const { scrollingElement, documentElement } = container.ownerDocument;
  return (scrollingElement as HTMLElement | null) ?? documentElement;
}

/** Px per second for a pointer at `y`. Negative goes up, 0 stays. */
export function scrollSpeed(y: number, top: number, bottom: number): number {
  const zone = Math.min(ZONE, (bottom - top) / 4);
  const depth = y < top + zone ? y - top - zone : y - bottom + zone;
  if (y >= top + zone && y <= bottom - zone) return 0;
  const share = Math.max(-1, Math.min(1, depth / zone));
  return share * Math.abs(share) * FASTEST;
}

export interface AutoScroll {
  /** Reports where the pointer is, in the window. */
  move: (y: number) => void;
  stop: () => void;
}

/** Scrolls as long as the pointer is held near the top or bottom edge. */
export function createAutoScroll(
  container: HTMLElement,
  onScroll: () => void
): AutoScroll {
  const scroller = scrollerOf(container);
  const { defaultView: view, documentElement } = container.ownerDocument;
  const isPage = scroller === container.ownerDocument.scrollingElement;
  let pointer = 0;
  let frame = 0;
  let last = 0;

  const speed = () => {
    const box = scroller.getBoundingClientRect();
    const height = documentElement.clientHeight;
    const top = isPage ? 0 : Math.max(0, box.top);
    const bottom = isPage ? height : Math.min(height, box.bottom);
    return scrollSpeed(pointer, top, bottom);
  };
  const step = (time: number) => {
    frame = 0;
    const by = speed();
    if (by === 0) return;
    // A slow frame must not turn into a jump.
    const elapsed = Math.min(50, last ? time - last : 16);
    last = time;
    const before = scroller.scrollTop;
    scroller.scrollTop = before + (by * elapsed) / 1000;
    if (scroller.scrollTop !== before) onScroll();
    frame = view?.requestAnimationFrame(step) ?? 0;
  };
  return {
    move(y) {
      pointer = y;
      if (frame || speed() === 0) return;
      last = 0;
      frame = view?.requestAnimationFrame(step) ?? 0;
    },
    stop() {
      if (frame) view?.cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
