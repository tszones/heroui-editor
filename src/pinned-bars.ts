const isPinned = (element: Element) =>
  /fixed|sticky/.test(getComputedStyle(element).position);

const ownOverlays =
  '[data-editor-overlay], [data-editor-floating-toolbar], [data-editor-slash-popover], [data-docked], [data-editor-head], [data-editor-foot], [data-table-pinned]';

/** How far below the top of the window a bar is looked for. */
const depths = [4, 28, 56];

/** Host bars that stay at the top while the page scrolls. */
export function findPinnedBars(
  root: HTMLElement,
  top = window.visualViewport?.offsetTop ?? 0
): Element[] {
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

/** Bottom edge of these bars, as far as they still are at the top. */
export function barsBottom(bars: Element[], top: number): number {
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
export const pinnedHeaderEnd = (root: HTMLElement): number =>
  root
    .closest('[data-editor-scroll]')
    ?.querySelector('[data-table-pinned]:not([hidden])')
    ?.getBoundingClientRect().bottom ?? Number.NEGATIVE_INFINITY;

/** How long the bars are taken to be the same ones. */
const rest = 150;

/**
 * Finding the bars makes the browser look through everything on the page. While
 * the page scrolls they are measured on every frame, but only looked for now
 * and then, and once more when it has come to rest.
 */
export class PinnedBars {
  private bars: Element[] = [];
  private until = 0;
  private timer = 0;

  constructor(private readonly onRest: () => void) {}

  read(root: HTMLElement): Element[] {
    if (performance.now() >= this.until) {
      this.bars = findPinnedBars(root);
      this.until = performance.now() + rest;
    } else if (!this.timer) {
      this.timer = window.setTimeout(() => {
        this.timer = 0;
        this.onRest();
      }, rest);
    }
    return this.bars;
  }

  stop() {
    window.clearTimeout(this.timer);
    this.timer = 0;
    this.until = 0;
    this.bars = [];
  }
}
