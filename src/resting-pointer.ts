let last: PointerEvent | null = null;

/** Notes what the mouse is on, for controls that are still on their way. */
export function rememberPointer(event: Event): void {
  if (event instanceof PointerEvent && event.pointerType !== 'touch')
    last = event;
}

/**
 * Tells controls that have just arrived about a mouse that already rests on
 * the text. It would have to move before they noticed it.
 */
export function replayPointer(container: HTMLElement): void {
  const target = last?.target;
  if (!last || !(target instanceof Element)) return;
  if (container.contains(target) && target.matches(':hover'))
    target.dispatchEvent(new PointerEvent('pointermove', last));
}
