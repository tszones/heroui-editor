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
