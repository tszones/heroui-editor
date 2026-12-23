const TABBABLE =
  'a[href], button, input, select, textarea, iframe, [tabindex], [contenteditable="true"]';

const isShown = (element: HTMLElement) =>
  element.getClientRects().length > 0 &&
  getComputedStyle(element).visibility !== 'hidden';

/** What Tab stops at inside `element`, in order. */
export function tabbableIn(element: HTMLElement): HTMLElement[] {
  return [...element.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (item) =>
      item.tabIndex >= 0 &&
      !item.matches(':disabled') &&
      !item.closest('[inert]') &&
      isShown(item)
  );
}
