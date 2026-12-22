/**
 * A finger that moves over a table is scrolling. Lexical listens on the window
 * and would select the cells passed before the browser takes over, so the event
 * stops here.
 */
export function stopTableSwipe(event: PointerEvent): boolean {
  if (event.pointerType !== 'touch') return false;
  if (event.target instanceof Element && event.target.closest('td, th'))
    event.stopPropagation();
  return true;
}

/** Pixels in a line, for a wheel that counts in lines. */
const LINE = 16;

/**
 * What lies on top of a table passes a sideways wheel on to it. The browser
 * would take the swipe for a step back in its history.
 */
export function scrollTableAlong(wrapper: HTMLElement, event: WheelEvent) {
  const { deltaX, deltaY, deltaMode, ctrlKey, shiftKey } = event;
  const distance = deltaX || (shiftKey ? deltaY : 0);
  if (!distance || ctrlKey) return;
  wrapper.scrollLeft += distance * (deltaMode === 1 ? LINE : 1);
  if (shiftKey || Math.abs(deltaX) > Math.abs(deltaY)) event.preventDefault();
}
