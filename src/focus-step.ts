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
