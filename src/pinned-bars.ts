const isPinned = (element: Element) =>
  /fixed|sticky/.test(getComputedStyle(element).position);

const ownOverlays =
  '[data-editor-overlay], [data-editor-floating-toolbar], [data-editor-slash-popover], [data-docked], [data-editor-head], [data-editor-foot], [data-table-pinned]';

/** How far below the top of the window a bar is looked for. */
const depths = [4, 28, 56];

/** Host bars that stay at the top while the page scrolls. */
function findPinnedBars(root: HTMLElement, top: number): Element[] {
  const box = root.getBoundingClientRect();
  const x = (Math.max(box.left, 0) + Math.min(box.right, innerWidth)) / 2;
  const bars = new Set<Element>();
  for (const depth of depths) {
    for (const hit of document.elementsFromPoint(x, top + depth)) {
      // Everything from here down is the page the document belongs to.
      if (hit.contains(root) || root.contains(hit)) break;
      if (hit.closest(ownOverlays)) continue;
      let bar: Element | null = hit;
      while (bar && !bar.contains(root) && !isPinned(bar))
        bar = bar.parentElement;
      if (bar && !bar.contains(root)) bars.add(bar);
    }
  }
  return [...bars];
}

const found = new WeakMap<HTMLElement, Element[]>();
let isFollowing = false;

/**
 * Looking for bars makes the browser go through every block of the document,
 * which takes several frames when it is long. What follows the page in each
 * frame of a scroll measures the bars found before instead.
 */
export function withKnownBars<T>(measure: () => T): T {
  isFollowing = true;
  try {
    return measure();
  } finally {
    isFollowing = false;
  }
}

/** The next look at the bars is a new search: one may have come or gone. */
export function forgetBars(root: HTMLElement | null) {
  if (root) found.delete(root);
}

/** Bottom edge of the bars of the host, as far as they are at the top. */
export function pinnedBottom(root: HTMLElement, top: number): number {
  const bars = (isFollowing && found.get(root)) || findPinnedBars(root, top);
  found.set(root, bars);
  let edge = top;
  for (const bar of bars) {
    const { top: start, bottom, height } = bar.getBoundingClientRect();
    if (start > top + Math.max(...depths) || height >= innerHeight / 3)
      continue;
    edge = Math.max(edge, bottom);
  }
  return edge;
}

/** Where the table header that stays at the top ends, if there is one. */
export function pinnedHeaderEnd(root: HTMLElement): number {
  // Asking for one that shows would go through the document to find none.
  const header = root
    .closest('[data-editor-scroll]')
    ?.querySelector<HTMLElement>('[data-table-pinned]');
  return header && !header.hidden
    ? header.getBoundingClientRect().bottom
    : Number.NEGATIVE_INFINITY;
}
