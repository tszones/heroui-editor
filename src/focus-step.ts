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

/**
 * Lets the Tab key that is being handled carry on from the edge of `element`,
 * as if everything in it were one stop. The browser still picks the next stop,
 * so dialogs, frames and the end of the page keep working.
 */
export function stepPast(element: HTMLElement, backwards: boolean): void {
  const mark = element.ownerDocument.createElement('span');
  mark.tabIndex = -1;
  mark.style.position = 'fixed';
  element.insertAdjacentElement(backwards ? 'beforebegin' : 'afterend', mark);
  mark.focus({ preventScroll: true });
  setTimeout(() => mark.remove());
}

const lastKeys = new WeakMap<Document, string>();

/** Tells whether focus is moving because of Tab, not because of a click. */
export function isTabbing(page: Document): boolean {
  if (!lastKeys.has(page)) {
    lastKeys.set(page, '');
    const options = { capture: true, passive: true };
    page.addEventListener(
      'keydown',
      ({ key, shiftKey }) =>
        void lastKeys.set(page, shiftKey ? `Shift+${key}` : key),
      options
    );
    page.addEventListener(
      'pointerdown',
      () => void lastKeys.set(page, ''),
      options
    );
  }
  return lastKeys.get(page)?.endsWith('Tab') ?? false;
}
