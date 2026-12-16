/** Fixed selection UI should close when its document moves under it. */
export function registerViewportDismiss(
  dismiss: () => void,
  panel?: { current: HTMLElement | null }
): () => void {
  const scroll = (event: Event) => {
    // A focused URL input can scroll horizontally to reveal its caret.
    if (event.target instanceof Node && panel?.current?.contains(event.target))
      return;
    dismiss();
  };
  window.addEventListener('scroll', scroll, true);
  window.addEventListener('resize', dismiss);
  return () => {
    window.removeEventListener('scroll', scroll, true);
    window.removeEventListener('resize', dismiss);
  };
}
