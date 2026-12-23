import { type RefObject, useLayoutEffect } from 'react';

/**
 * A vertical wheel scrolls the single-row toolbar sideways while it overflows.
 * Native horizontal wheel and trackpad gestures are left to the browser.
 */
export function useToolbarWheel(scrollRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (element.scrollWidth <= element.clientWidth) return;
      if (
        event.deltaY === 0 ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      )
        return;
      const max = element.scrollWidth - element.clientWidth;
      const next = Math.min(
        Math.max(element.scrollLeft + event.deltaY, 0),
        max
      );
      if (next === element.scrollLeft) return;
      event.preventDefault();
      element.scrollLeft = next;
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [scrollRef]);
}
