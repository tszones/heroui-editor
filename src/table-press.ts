import { scrollSpeed } from './auto-scroll.ts';

/** Px a press may slip before it turns into a drag. */
const THRESHOLD = { mouse: 3, touch: 8 };

export interface PressEvents {
  onStart?: () => void;
  onMove: (pointer: PointerEvent) => void;
  /** `done` is false when the drag was given up. */
  onEnd: (done: boolean, pointer: PointerEvent | null) => void;
}

/**
 * Follows a press until it ends. Nothing happens before it moves, so the same
 * control can also be clicked.
 */
export function trackPress(press: PointerEvent, events: PressEvents): void {
  if (press.button !== 0 || !press.isPrimary) return;
  const page = (press.target as Element).ownerDocument;
  const slip =
    press.pointerType === 'touch' ? THRESHOLD.touch : THRESHOLD.mouse;
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  let isDragging = false;

  const end = (done: boolean, pointer: PointerEvent | null) => {
    listeners.abort();
    if (isDragging) events.onEnd(done, pointer);
  };
  const block = (event: Event) => {
    if (event.cancelable) event.preventDefault();
  };
  page.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== press.pointerId) return;
      if (!isDragging) {
        const x = event.clientX - press.clientX;
        const y = event.clientY - press.clientY;
        if (Math.hypot(x, y) < slip) return;
        isDragging = true;
        events.onStart?.();
      }
      events.onMove(event);
    },
    options
  );
  page.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerId === press.pointerId) end(true, event);
    },
    options
  );
  page.addEventListener('pointercancel', () => end(false, null), options);
  // Elements that lose the focus pass here too.
  const view = page.defaultView;
  view?.addEventListener(
    'blur',
    ({ target }) => {
      if (target === view) end(false, null);
    },
    options
  );
  page.addEventListener('selectstart', block, options);
  page.addEventListener('touchmove', block, { ...options, passive: false });
  view?.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !isDragging) return;
      event.preventDefault();
      event.stopPropagation();
      end(false, null);
    },
    options
  );
}

/** Scrolls a box sideways while the pointer is held near one of its ends. */
export function createSideScroll(box: HTMLElement, onScroll: () => void) {
  let pointer = 0;
  let frame = 0;
  let last = 0;
  const speed = () => {
    const { left, right } = box.getBoundingClientRect();
    return box.scrollWidth > box.clientWidth
      ? scrollSpeed(pointer, left, right)
      : 0;
  };
  const step = (time: number) => {
    frame = 0;
    const by = speed();
    if (by === 0) return;
    const elapsed = Math.min(50, last ? time - last : 16);
    last = time;
    const before = box.scrollLeft;
    box.scrollLeft = before + (by * elapsed) / 1000;
    if (box.scrollLeft !== before) onScroll();
    frame = requestAnimationFrame(step);
  };
  return {
    move(x: number) {
      pointer = x;
      if (frame || speed() === 0) return;
      last = 0;
      frame = requestAnimationFrame(step);
    },
    stop: () => cancelAnimationFrame(frame),
  };
}
