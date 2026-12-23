import {
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';

import { isTouchScreen } from './platform.ts';

function subscribe(change: () => void) {
  const queries = ['(pointer: coarse)', '(hover: none)'].map((query) =>
    window.matchMedia(query)
  );
  for (const query of queries) query.addEventListener('change', change);
  return () => {
    for (const query of queries) query.removeEventListener('change', change);
  };
}

/** A finger swipes the row; a mouse gets a menu for what does not fit. */
export function useCoarsePointer() {
  return useSyncExternalStore(subscribe, isTouchScreen, () => false);
}

/** The same, but a server cannot know, so its page works for a finger too. */
export function useMayBeCoarse() {
  return useSyncExternalStore(subscribe, isTouchScreen, () => true);
}

export interface FitEntry {
  id: string;
  /** Lower numbers leave first. A divider has none and follows its neighbours. */
  priority: number | null;
  width: number;
}

/** Dividers that would stand at an edge or beside another divider. */
function looseDividers(entries: FitEntry[], hidden: Set<string>) {
  const loose = new Set<string>();
  let pending: string | null = null;
  let hasItem = false;
  for (const { id, priority } of entries) {
    if (priority !== null) {
      if (hidden.has(id)) continue;
      hasItem = true;
      pending = null;
    } else if (!hasItem || pending) loose.add(id);
    else pending = id;
  }
  if (pending) loose.add(pending);
  return loose;
}

/** What has to leave a row of `room` pixels so the rest fits. */
export function fitToolbar(
  entries: FitEntry[],
  room: number,
  gap: number,
  menuWidth: number
): Set<string> {
  const leaving = entries
    .map((entry, index) => ({ ...entry, index }))
    .filter((entry) => entry.priority !== null)
    .sort(
      (a, b) => Number(a.priority) - Number(b.priority) || b.index - a.index
    );
  const gone = new Set<string>();
  for (;;) {
    const hidden = new Set([...gone, ...looseDividers(entries, gone)]);
    const shown = entries.filter(({ id }) => !hidden.has(id));
    const menu = gone.size ? menuWidth + gap : 0;
    const total = shown.reduce((sum, { width }) => sum + width, 0);
    if (total + gap * Math.max(0, shown.length - 1) + menu <= room)
      return hidden;
    const next = leaving.shift();
    if (!next) return hidden;
    gone.add(next.id);
  }
}

/** The width a row could have, also when its frame shrinks around it. */
function widestRoom(row: HTMLElement) {
  const { maxWidth, width } = row.style;
  row.style.maxWidth = '100%';
  row.style.width = '100000px';
  const room = row.clientWidth;
  row.style.maxWidth = maxWidth;
  row.style.width = width;
  return room;
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>) {
  return a.size === b.size && [...a].every((id) => b.has(id));
}

const nothing: ReadonlySet<string> = new Set();

/**
 * Measures a row and tells which of its items do not fit. Widths of hidden
 * items are remembered, so a row that grows takes them back in one step.
 */
export function useToolbarFit(
  row: RefObject<HTMLElement | null>,
  enabled: boolean
): ReadonlySet<string> {
  const widths = useRef(new Map<string, number>());
  const [hidden, setHidden] = useState(nothing);
  const measure = useCallback(() => {
    const element = row.current;
    if (!element) return;
    if (!enabled) return setHidden(nothing);
    const style = getComputedStyle(element);
    const room =
      widestRoom(element) -
      Number.parseFloat(style.paddingInlineStart) -
      Number.parseFloat(style.paddingInlineEnd);
    // Nothing is laid out yet, for example in a closed dialog.
    if (room <= 0) return;
    const entries = [
      ...element.querySelectorAll<HTMLElement>('[data-toolbar-item]'),
    ].map((item): FitEntry => {
      const id = item.dataset.toolbarItem ?? '';
      if (!item.hidden) {
        const own = getComputedStyle(item);
        widths.current.set(
          id,
          item.getBoundingClientRect().width +
            Number.parseFloat(own.marginInlineStart) +
            Number.parseFloat(own.marginInlineEnd)
        );
      }
      const { priority } = item.dataset;
      return {
        id,
        priority: priority === undefined ? null : Number(priority),
        width: widths.current.get(id) ?? 0,
      };
    });
    const menu = element.querySelector<HTMLElement>('[data-toolbar-more]');
    const next = fitToolbar(
      entries,
      room + 0.5,
      Number.parseFloat(style.columnGap) || 0,
      menu?.offsetWidth || 32
    );
    setHidden((last) => (sameSet(last, next) ? last : next));
  }, [enabled, row]);
  // Runs before the browser paints, so nobody sees a row that is too long.
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return;
    // In the same frame, or a cut-off button would show for one.
    const observer = new ResizeObserver(() => flushSync(measure));
    observer.observe(element);
    // A frame that hugs the row does not grow by itself; the editor does.
    const outside =
      element.closest('[data-editor-toolbar]') ?? element.parentElement;
    if (outside) observer.observe(outside);
    for (const item of element.querySelectorAll('[data-toolbar-item]'))
      observer.observe(item);
    return () => observer.disconnect();
  }, [measure, row, hidden]);
  return hidden;
}
