import { isTouchScreen } from './platform.ts';

/** The strips that stay on the screen above and below a growing editor. */
const stripOf = (root: Element, name: 'head' | 'foot') =>
  root
    .closest('[data-editor-frame]')
    ?.querySelector<HTMLElement>(`[data-editor-${name}]`) ?? null;
export const headOf = (root: Element) => stripOf(root, 'head');
export const footOf = (root: Element) => stripOf(root, 'foot');

export const isSticky = (element: Element) =>
  getComputedStyle(element).position === 'sticky';

/** Lower edge of the bars that stay on the screen above a growing editor. */
export function stickyBottom(root: HTMLElement): number {
  const head = headOf(root);
  // An editor without a toolbar has nothing there that could be covered.
  return head?.offsetHeight && isSticky(head)
    ? head.getBoundingClientRect().bottom
    : Number.NEGATIVE_INFINITY;
}

/** A box of the host that scrolls the editor. `null` stands for the page. */
export function scrollBoxOf(frame: Element): HTMLElement | null {
  let element = frame.parentElement;
  while (element && element !== document.body) {
    if (/auto|scroll/.test(getComputedStyle(element).overflowY)) return element;
    element = element.parentElement;
  }
  return null;
}

const pixels = (value: string) => Number.parseFloat(value) || 0;

/** Set outside of a box that scrolls, the bar of the host is not in the box. */
function isBarOutside(frame: HTMLElement, box: HTMLElement): boolean {
  const read = (element: Element | null) =>
    element &&
    getComputedStyle(element).getPropertyValue('--editor-sticky-top');
  return read(frame) === read(box.parentElement);
}

/** Scroll padding of the page or the box while the focus is in the editor. */
class ScrollPadding {
  private restore: (() => void) | null = null;

  constructor(
    private readonly scroller: HTMLElement,
    private readonly head: HTMLElement,
    private readonly foot: HTMLElement | null
  ) {}

  release() {
    this.restore?.();
    this.restore = null;
  }

  private set(top: number, bottom: number | null) {
    const { style } = this.scroller;
    const { scrollPaddingTop, scrollPaddingBottom } = style;
    style.scrollPaddingTop = `${top}px`;
    if (bottom !== null) style.scrollPaddingBottom = `${bottom}px`;
    this.restore = () => {
      style.scrollPaddingTop = scrollPaddingTop;
      if (bottom !== null) style.scrollPaddingBottom = scrollPaddingBottom;
    };
  }

  /**
   * While one writes, the browser and Lexical keep the caret off the strips.
   * On a phone the toolbar rests on the keyboard instead, and the padding would
   * be taller than what is left of a screen on its side.
   */
  forText() {
    this.release();
    if (isTouchScreen()) return;
    const host = getComputedStyle(this.scroller);
    // `top` starts at the padding of the box, scroll padding at its edge.
    const top =
      pixels(host.paddingTop) +
      pixels(getComputedStyle(this.head).top) +
      this.head.offsetHeight;
    const bottom = this.foot?.offsetHeight ?? 0;
    this.set(
      Math.max(pixels(host.scrollPaddingTop), top),
      bottom > 0 ? bottom : null
    );
  }

  /**
   * A field inside a strip counts as hidden by the padding, the host's too. The
   * browser would scroll the page for it when it gets the focus and on every
   * key.
   */
  forStrip() {
    this.release();
    this.set(0, 0);
  }
}

/**
 * CSS keeps toolbars and panels on the screen while the page scrolls an editor
 * without a height. It needs some sizes it cannot see itself: how tall the
 * strips above and below the text are, and the box around, if there is one.
 */
export function watchEditorView(canvas: HTMLElement | null) {
  if (!canvas) return;
  const frame = canvas.closest<HTMLElement>('[data-editor-frame]');
  const head = headOf(canvas);
  const foot = footOf(canvas);
  if (!frame || !head) return;
  const box = scrollBoxOf(frame);
  const padding = new ScrollPadding(
    box ?? document.documentElement,
    head,
    foot
  );

  const pad = (target: EventTarget | null) => {
    if (!(target instanceof Node && frame.contains(target) && isSticky(head)))
      padding.release();
    else if (canvas.contains(target)) padding.forText();
    else padding.forStrip();
  };
  const measure = () => {
    const text = canvas.firstElementChild;
    const scrollsItself =
      text instanceof HTMLElement &&
      text.offsetHeight > canvas.clientHeight + 1;
    frame.toggleAttribute('data-editor-scrolls', scrollsItself);
    const { style } = frame;
    style.setProperty('--editor-head', `${head.offsetHeight}px`);
    style.setProperty('--editor-foot', `${foot?.offsetHeight ?? 0}px`);
    if (box) {
      const { paddingTop, paddingBottom } = getComputedStyle(box);
      style.setProperty('--editor-scrollport', `${box.clientHeight}px`);
      style.setProperty('--editor-box-top', paddingTop);
      style.setProperty('--editor-box-bottom', paddingBottom);
      if (isBarOutside(frame, box))
        style.setProperty('--editor-bar-top', '0px');
      else style.removeProperty('--editor-bar-top');
    }
    pad(document.activeElement);
  };

  const events = new AbortController();
  const { signal } = events;
  frame.addEventListener('focusin', ({ target }) => pad(target), { signal });
  // The browser scrolls to what gets the focus before `focusin` tells about it.
  frame.addEventListener('focusout', (event) => pad(event.relatedTarget), {
    signal,
  });
  const sizes = new ResizeObserver(measure);
  for (const element of [canvas, canvas.firstElementChild, head, foot, box])
    if (element) sizes.observe(element);
  measure();
  return () => {
    events.abort();
    sizes.disconnect();
    padding.release();
  };
}
