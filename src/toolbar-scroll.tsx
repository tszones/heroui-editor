import {
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  useLayoutEffect,
} from 'react';

function toolbarControls(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((element) => element.getClientRects().length > 0);
}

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

function revealToolbarControl(container: HTMLElement, control: HTMLElement) {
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

/**
 * Keyboard arrow navigation matches the ARIA toolbar pattern without using
 * React Aria's focus restoration. That restoration moved focus back to the last
 * focused button when the pointer re-entered the toolbar, which scrolled the
 * horizontal rail under the pointer and dropped the click on the wrong button.
 */
export function onToolbarKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  if (
    event.target instanceof HTMLElement &&
    event.target.closest('input, textarea, select, [contenteditable="true"]')
  )
    return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const container = event.currentTarget;
  const controls = toolbarControls(container);
  const index = controls.indexOf(document.activeElement as HTMLElement);
  if (index === -1) return;
  event.preventDefault();
  event.stopPropagation();
  const nextIndex =
    event.key === 'ArrowRight'
      ? Math.min(index + 1, controls.length - 1)
      : Math.max(index - 1, 0);
  const next = controls[nextIndex];
  if (!next) return;
  next.focus({ preventScroll: true });
  revealToolbarControl(container, next);
}

/**
 * A vertical wheel scrolls the single-row toolbar sideways while it overflows.
 * Native horizontal wheel and trackpad gestures are left to the browser.
 */
export function useToolbarWheel(scrollRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (element.scrollWidth <= element.clientWidth) return;
      if (
        event.deltaY === 0 ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      )
        return;
      const max = element.scrollWidth - element.clientWidth;
      const next = Math.min(
        Math.max(element.scrollLeft + event.deltaY, 0),
        max
      );
      if (next === element.scrollLeft) return;
      event.preventDefault();
      element.scrollLeft = next;
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [scrollRef]);
}
