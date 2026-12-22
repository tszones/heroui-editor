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
