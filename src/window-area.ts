import { scrollBoxOf, stickyBottom } from './editor-view.ts';
import { barsBottom, findPinnedBars } from './pinned-bars.ts';
import { isTouchScreen } from './platform.ts';
import type { Area } from './selection-toolbar-geometry.ts';

/** Top of a toolbar resting on the on-screen keyboard, if there is one. */
export const dockedTop = () =>
  document
    .querySelector('[data-toolbar-bar][data-docked]')
    ?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;

/** Lower edge of the window, above the on-screen keyboard. */
export function windowBottom(): number {
  const viewport = window.visualViewport;
  return (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight);
}

/** The window without the host's fixed bar and the on-screen keyboard. */
export function readWindowArea(
  root: HTMLElement,
  bars = findPinnedBars(root)
): Area {
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const left = viewport?.offsetLeft ?? 0;
  return {
    top: barsBottom(bars, top),
    left,
    right: left + (viewport?.width ?? window.innerWidth),
    bottom: windowBottom(),
  };
}

/**
 * A phone on its side shows two or three lines above the keyboard. A toolbar
 * there would cover the very words one is writing or selecting.
 */
export function isTooShort({ top, bottom }: Area): boolean {
  return isTouchScreen() && bottom - top < 160;
}

/** The same without the editor's toolbar while that rests on the keyboard. */
export function readScreenArea(root: HTMLElement, bars?: Element[]): Area {
  const area = readWindowArea(root, bars);
  return { ...area, bottom: Math.min(area.bottom, dockedTop()) };
}

/** Visible part of the document: its scroller, minus the editor's own toolbar. */
export function readVisibleArea(
  root: HTMLElement,
  panel: HTMLElement | null,
  /** The panel takes the place of a toolbar resting on the keyboard. */
  overDock = false,
  /** Bars at the top of the window, when they are known already. */
  bars?: Element[]
): Area {
  const area = overDock
    ? readWindowArea(root, bars)
    : readScreenArea(root, bars);
  const scroller = root.closest<HTMLElement>('[data-editor-scroll]');
  // Without a scroll of its own the document is part of the page, and so is the
  // space above it.
  if (scroller && getComputedStyle(scroller).overflowY !== 'visible')
    area.top = Math.max(area.top, scroller.getBoundingClientRect().top);
  const frame = scroller?.parentElement ?? root.parentElement;
  const rootTop = (scroller ?? root).getBoundingClientRect().top;
  for (const bar of frame?.querySelectorAll('[role="toolbar"]') ?? []) {
    if (bar === panel || bar.contains(root)) continue;
    const { bottom } = bar.getBoundingClientRect();
    if (bottom <= rootTop + 1) area.top = Math.max(area.top, bottom);
  }
  area.top = Math.max(area.top, stickyBottom(root));
  return area;
}

/**
 * The selection has scrolled out of the part of the document one can see. With
 * `keepOpen` only the document's own scroller counts, not the page around it.
 */
export function isOutOfView(
  root: HTMLElement,
  rect: DOMRect,
  keepOpen = false
): boolean {
  const scroller = root.closest('[data-editor-scroll]');
  const box = scroller?.getBoundingClientRect();
  if (keepOpen)
    return box ? rect.bottom <= box.top || rect.top >= box.bottom : false;
  const host = scrollBoxOf(scroller ?? root)?.getBoundingClientRect();
  const top = Math.max(
    barsBottom(findPinnedBars(root, 0), 0),
    box?.top ?? 0,
    host?.top ?? 0,
    stickyBottom(root)
  );
  const bottom = Math.min(
    window.innerHeight,
    box?.bottom ?? window.innerHeight,
    host?.bottom ?? window.innerHeight
  );
  return rect.bottom <= top || rect.top >= bottom;
}
