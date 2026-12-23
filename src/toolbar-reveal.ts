/**
 * Keep keyboard focus inside the visible part of the horizontal rail without
 * calling scrollIntoView, which can also move the document vertically.
 */
function scrollingHost(container: HTMLElement, control: HTMLElement) {
  let node: HTMLElement | null = control.parentElement;
  while (node && container.contains(node)) {
    const overflow = getComputedStyle(node).overflowX;
    if (
      (overflow === 'auto' || overflow === 'scroll') &&
      node.scrollWidth > node.clientWidth + 1
    ) {
      return node;
    }
    if (node === container) break;
    node = node.parentElement;
  }
  return container;
}

export function revealToolbarControl(
  container: HTMLElement,
  control: HTMLElement
) {
  const host = scrollingHost(container, control);
  const box = host.getBoundingClientRect();
  const target = control.getBoundingClientRect();
  const padding = 8;
  if (target.left < box.left + padding) {
    host.scrollLeft -= box.left + padding - target.left;
  } else if (target.right > box.right - padding) {
    host.scrollLeft += target.right - (box.right - padding);
  }
}
