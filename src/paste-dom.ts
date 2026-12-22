/** Small DOM helpers shared by the importers for pasted HTML. */

/** Office writes `mso-` properties that `element.style` leaves out. */
export function rawStyle(element: Element): string {
  return element.getAttribute('style') ?? '';
}

export function moveChildren(from: Node, to: Node): void {
  while (from.firstChild) to.appendChild(from.firstChild);
}

/** Changes the tag. Only the attributes the importer reads are kept. */
export function renameElement(element: Element, tag: string): HTMLElement {
  const next = element.ownerDocument.createElement(tag);
  for (const name of ['style', 'class', 'align', 'dir']) {
    const value = element.getAttribute(name);
    if (value !== null) next.setAttribute(name, value);
  }
  moveChildren(element, next);
  element.replaceWith(next);
  return next;
}

/** Content copied from this editor names its style on the block's own tag. */
export function copyLook(from: Element, to: Element): void {
  for (const name of [
    'data-block-style',
    'data-block-options',
    'data-block-caption',
  ]) {
    const value = from.getAttribute(name);
    if (value !== null) to.setAttribute(name, value);
  }
}

export function unwrapElement(element: Element): void {
  const { parentNode } = element;
  if (!parentNode) return;
  while (element.firstChild)
    parentNode.insertBefore(element.firstChild, element);
  element.remove();
}

/** The next element, if only whitespace and comments stand between. */
export function nextSiblingElement(element: Element): Element | null {
  let next = element.nextSibling;
  while (next && next.nodeType !== Node.ELEMENT_NODE) {
    if (next.nodeType === Node.TEXT_NODE && next.textContent?.trim())
      return null;
    next = next.nextSibling;
  }
  return next as Element | null;
}
