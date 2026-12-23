const FOCUSABLE_SELECTOR =
  'a[href], button, input, select, textarea, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

function isFocusable(target: EventTarget | null): boolean {
  return (
    target instanceof Element && Boolean(target.closest(FOCUSABLE_SELECTOR))
  );
}

/** Fixed selection UI should close when its document moves under it. */
export function registerViewportDismiss(
  dismiss: () => void,
  panel?: { current: HTMLElement | null },
  /** Typing can scroll too, and that event may arrive after the menu opened. */
  hasMoved: () => boolean = () => true,
  /** It stays open, so a press elsewhere belongs to the page. */
  isHeld: () => boolean = () => false
): () => void {
  let suppressFocus = false;
  let resetTimer: number | undefined;
  const clearFocusSuppression = () => {
    suppressFocus = false;
    if (resetTimer === undefined) return;
    window.clearTimeout(resetTimer);
    resetTimer = undefined;
  };
  const scroll = (event: Event) => {
    // A focused URL input can scroll horizontally to reveal its caret.
    if (event.target instanceof Node && panel?.current?.contains(event.target))
      return;
    if (!isHeld() && hasMoved()) dismiss();
  };
  const pointerDown = (event: PointerEvent) => {
    const current = panel?.current;
    if (isHeld()) return;
    if (!current || window.getComputedStyle(current).visibility === 'hidden')
      return;
    if (event.target instanceof Node && current.contains(event.target)) return;
    if (!isFocusable(event.target)) {
      suppressFocus = true;
      event.preventDefault();
      resetTimer = window.setTimeout(clearFocusSuppression, 0);
    }
    dismiss();
  };
  const mouseDown = (event: MouseEvent) => {
    if (!suppressFocus) return;
    clearFocusSuppression();
    event.preventDefault();
  };
  window.addEventListener('scroll', scroll, true);
  window.addEventListener('resize', dismiss);
  window.addEventListener('pointerdown', pointerDown, true);
  window.addEventListener('mousedown', mouseDown, true);
  return () => {
    clearFocusSuppression();
    window.removeEventListener('scroll', scroll, true);
    window.removeEventListener('resize', dismiss);
    window.removeEventListener('pointerdown', pointerDown, true);
    window.removeEventListener('mousedown', mouseDown, true);
  };
}
