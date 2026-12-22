import type { EditorConfig } from 'lexical';

export const laneIds = ['first', 'second', 'third', 'fourth', 'fifth'] as const;
export type SplitLane = (typeof laneIds)[number];

const layouts = [
  'split',
  'columns',
  /** Columns without a frame, made by dropping a block beside another. */
  'sideBySide',
  'card',
  'collapsible',
] as const;
export type RegionLayout = (typeof layouts)[number];

const LANE_LABELS: Record<SplitLane, string> = {
  first: 'First lane',
  second: 'Second lane',
  third: 'Third lane',
  fourth: 'Fourth lane',
  fifth: 'Fifth lane',
};

export const isLane = (id: unknown): id is SplitLane =>
  laneIds.some((lane) => lane === id);

export const regionLayout = (value: unknown): RegionLayout =>
  layouts.find((layout) => layout === value) ?? 'split';

/** True for layouts whose lanes can be added and taken away. */
export const isColumnLayout = (layout: RegionLayout): boolean =>
  layout === 'columns' || layout === 'sideBySide';

/** A usable number of lanes. Without one, the usual number for the layout. */
export function laneCount(layout: RegionLayout, wanted?: unknown): number {
  const usual = layout === 'columns' ? 3 : 2;
  if (!isColumnLayout(layout) || !Number.isInteger(wanted)) return usual;
  return Math.max(2, Math.min(laneIds.length, Number(wanted)));
}

export function createLaneDOM(
  config: EditorConfig,
  layout: RegionLayout,
  lane: SplitLane
): HTMLElement {
  const title =
    lane === 'first' && (layout === 'card' || layout === 'collapsible');
  const element = document.createElement(
    title && layout === 'collapsible' ? 'summary' : 'div'
  );
  element.className =
    layout === 'sideBySide'
      ? 'min-w-0 wrap-anywhere'
      : (config.theme.splitLane ?? 'min-w-0 px-3 py-2');
  if (title) element.classList.add('font-semibold');
  if (element.tagName === 'SUMMARY') {
    element.classList.add('cursor-pointer', '[&>p:first-child]:inline');
    element.addEventListener('click', (event) => {
      if (event.target !== element && element.isContentEditable)
        event.preventDefault();
    });
  }
  element.setAttribute('data-split-lane', lane);
  if (element.tagName !== 'SUMMARY') {
    element.setAttribute('role', 'group');
    element.setAttribute('aria-label', title ? 'Title' : LANE_LABELS[lane]);
  }
  return element;
}
