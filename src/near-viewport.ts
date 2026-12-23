import { useCallback, useState } from 'react';

/** Starts shortly before an element scrolls into view, so its content is ready. */
const nearMargin = '50px 0px';

/** The nearest ancestor that takes up layout space: `contents` has no box. */
export function layoutBox(element: Element | null): Element | null {
  let node = element;
  while (node && getComputedStyle(node).display === 'contents')
    node = node.parentElement;
  return node;
}

/**
 * Runs `enter` the first time `element` is at or near the viewport, or at once
 * where IntersectionObserver is unavailable. Returns its cleanup.
 */
export function whenNearViewport(
  element: Element,
  enter: () => void,
  rootMargin = nearMargin
): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    enter();
    return () => {};
  }
  let stopped = false;
  const observer = new IntersectionObserver(
    (entries) => {
      if (stopped || !entries.some((entry) => entry.isIntersecting)) return;
      stopped = true;
      observer.disconnect();
      enter();
    },
    { rootMargin }
  );
  observer.observe(element);
  return () => {
    stopped = true;
    observer.disconnect();
  };
}

const itself = <E extends Element>(element: E) => element;

/**
 * A ref callback and whether the element has reached the viewport. It stays
 * true once reached, so drawn content does not leave again on scroll.
 */
export function useNearViewport<E extends Element>(
  observe: (element: E) => Element | null = itself
): [(element: E | null) => (() => void) | void, boolean] {
  const [near, setNear] = useState(false);
  const ref = useCallback(
    (element: E | null) => {
      if (!element || near) return;
      const target = observe(element);
      if (!target) return;
      return whenNearViewport(target, () => setNear(true));
    },
    [near, observe]
  );
  return [ref, near];
}
