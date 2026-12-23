import { findCaret, scrollToCaret } from './caret-in-view.ts';
import { addDockedBar, removeDockedBar } from './docked-bars.ts';
import { isSticky } from './editor-view.ts';
import { withKnownBars } from './pinned-bars.ts';
import { isTouchScreen } from './platform.ts';
import { followScroll } from './scroll-reach.ts';
import { isTooShort, readWindowArea } from './window-area.ts';

const SPACE = 8;
/** The browser scrolls for a while after the keyboard moved in. */
const SETTLED = 160;
const CONTROL = 'button, input, select, textarea, a[href]';

/** The bars on the keyboard. For a moment two editors can have one each. */
const docks = new Set<object>();
/** Room the page kept under the caret before a bar needed some. */
let pagePadding = '';

/** Where the slot would be if its strip did not stick to the screen. */
function restingPlace(slot: HTMLElement) {
  const { top, height } = slot.getBoundingClientRect();
  const strip = slot.closest('[data-editor-head], [data-editor-foot]');
  if (!strip?.parentElement || !isSticky(strip))
    return { top, bottom: top + height, height };
  const natural =
    strip.previousElementSibling?.getBoundingClientRect().bottom ??
    strip.parentElement.getBoundingClientRect().top;
  const shift = natural - strip.getBoundingClientRect().top;
  return { top: top + shift, bottom: top + shift + height, height };
}

/**
 * On a phone the toolbar scrolls away as soon as the keyboard opens. While one
 * is writing and its own place is off the screen, the toolbar rests on the
 * keyboard instead. `slot` stays in the page and keeps the room; `bar` moves.
 */
class KeyboardDock {
  private frame = 0;
  private docked = false;
  private padded: HTMLElement | null = null;
  /** The keyboard moved in or the text grew: the caret may be under the bar. */
  private reveal = false;
  /** What the last look found hidden, to notice that scrolling is no help. */
  private hidden = Number.POSITIVE_INFINITY;
  private timer = 0;
  private rest = 0;
  private readonly events = new AbortController();
  private readonly size: ResizeObserver;
  private readonly growth: ResizeObserver;

  constructor(
    private readonly slot: HTMLElement,
    private readonly bar: HTMLElement,
    private readonly root: () => HTMLElement | null
  ) {
    const options = {
      signal: this.events.signal,
      capture: true,
      passive: true,
    };
    for (const name of ['focusin', 'focusout', 'resize'])
      window.addEventListener(name, this.schedule, options);
    // Of all the editors on a page only the one in use has to follow.
    followScroll({
      root,
      isMovedBy: () => this.docked || this.inUse(root()),
      follow: this.schedule,
      signal: options.signal,
    });
    window.visualViewport?.addEventListener('resize', this.schedule, options);
    window.visualViewport?.addEventListener('scroll', this.pan, options);
    window.visualViewport?.addEventListener('resize', this.look, options);
    // From here on the reader decides what is on the screen.
    window.addEventListener(
      'touchmove',
      () => {
        this.reveal = false;
      },
      options
    );
    document.addEventListener('selectionchange', this.follow, options);
    bar.addEventListener('mousedown', this.keepFocus, {
      signal: options.signal,
    });
    this.size = new ResizeObserver(this.schedule);
    this.size.observe(bar);
    this.growth = new ResizeObserver(this.look);
    // This file can arrive after the keyboard did.
    this.look();
  }

  destroy() {
    this.events.abort();
    this.size.disconnect();
    this.growth.disconnect();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timer);
    clearTimeout(this.rest);
    this.release();
  }

  private readonly look = () => {
    this.reveal = true;
    this.hidden = Number.POSITIVE_INFINITY;
    this.schedule();
  };

  /** Enter moves the caret down; an editor with room to spare does not grow. */
  private readonly follow = () => {
    if (this.docked && getSelection()?.isCollapsed) this.look();
  };

  /** A tap that just misses a button must not put the keyboard away. */
  private readonly keepFocus = (event: MouseEvent) => {
    const { target } = event;
    if (this.docked && target instanceof Element && !target.closest(CONTROL))
      event.preventDefault();
  };

  /**
   * The keyboard covers the page and the view slides over it, taking the bar
   * along for some frames. Hide it until the view rests. A page with
   * `interactive-widget=resizes-content` gets shorter instead and never slides.
   */
  private readonly pan = () => {
    this.schedule();
    if (!this.docked) return;
    this.bar.dataset.docked = 'moving';
    clearTimeout(this.rest);
    this.rest = window.setTimeout(() => {
      if (this.docked) this.bar.dataset.docked = '';
    }, SETTLED);
  };

  private readonly schedule = () => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.refresh();
    });
  };

  /** Writing, or using the toolbar or one of its menus. */
  private inUse(root: HTMLElement | null): boolean {
    const active = document.activeElement;
    return (
      (root !== null && active === root) ||
      this.bar.contains(active) ||
      Boolean(this.bar.querySelector('[aria-expanded="true"]'))
    );
  }

  private refresh() {
    const root = this.root();
    if (!root || !isTouchScreen() || !this.inUse(root)) return this.release();
    const area = withKnownBars(() => readWindowArea(root));
    if (isTooShort(area)) return this.release();
    const place = restingPlace(this.slot);
    if (place.top >= area.top - 1 && place.bottom <= area.bottom + 1)
      return this.release();
    if (!this.docked) this.dock(place.height, root);
    const { bar } = this;
    bar.style.width = `${area.right - area.left}px`;
    // Measured, not computed: a transformed parent changes what `fixed` means.
    const box = bar.getBoundingClientRect();
    this.nudge('left', area.left - box.left);
    this.nudge('bottom', box.bottom - area.bottom);
    document.documentElement.style.scrollPaddingBottom = `${box.height + SPACE}px`;
    if (this.reveal) this.showCaretIn(SETTLED, root);
  }

  private showCaretIn(delay: number, root: HTMLElement) {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.showCaret(root), delay);
  }

  private showCaret(root: HTMLElement) {
    if (!this.docked || !this.reveal) return;
    const caret = findCaret(root);
    const hidden = caret
      ? caret.bottom + SPACE - this.bar.getBoundingClientRect().top
      : 0;
    const stuck = hidden >= this.hidden;
    if (!caret || hidden < 1 || (stuck && this.padded)) {
      this.reveal = false;
      return;
    }
    if (stuck) this.makeRoom(root);
    this.hidden = stuck ? Number.POSITIVE_INFINITY : hidden;
    scrollToCaret(caret);
    // A scroll of the browser's own may still be running and win; look again.
    this.showCaretIn(SETTLED * 3, root);
  }

  /** The page ends right under the text: let the last line rise above the bar. */
  private makeRoom(root: HTMLElement) {
    const area = root.closest<HTMLElement>('[data-editor-scroll]') ?? root;
    area.style.paddingBottom = `${this.bar.offsetHeight + SPACE}px`;
    this.padded = area;
  }

  private nudge(side: 'left' | 'bottom', distance: number) {
    if (Math.abs(distance) < 0.5) return;
    const { style } = this.bar;
    style[side] = `${Number.parseFloat(style[side]) + distance}px`;
  }

  private dock(height: number, root: HTMLElement) {
    this.docked = true;
    addDockedBar(this.bar);
    this.growth.observe(root);
    this.slot.style.height = `${height}px`;
    this.bar.dataset.docked = '';
    this.bar.style.left = '0px';
    this.bar.style.bottom = '0px';
    // The bar now covers what was free a moment ago.
    this.hidden = Number.POSITIVE_INFINITY;
    if (docks.size === 0)
      pagePadding = document.documentElement.style.scrollPaddingBottom;
    docks.add(this);
  }

  private release() {
    if (!this.docked) return;
    this.docked = false;
    this.growth.disconnect();
    this.slot.style.height = '';
    removeDockedBar(this.bar);
    delete this.bar.dataset.docked;
    if (this.padded) this.padded.style.paddingBottom = '';
    this.padded = null;
    for (const side of ['left', 'bottom', 'width'] as const)
      this.bar.style[side] = '';
    docks.delete(this);
    if (docks.size === 0)
      document.documentElement.style.scrollPaddingBottom = pagePadding;
  }
}

/** Keeps the toolbar in reach while writing on a phone. Returns the cleanup. */
export function dockOnKeyboard(
  slot: HTMLElement,
  bar: HTMLElement,
  root: () => HTMLElement | null
): () => void {
  const dock = new KeyboardDock(slot, bar, root);
  return () => dock.destroy();
}
