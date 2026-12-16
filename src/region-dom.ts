import type { EditorConfig } from 'lexical';
import type { RegionLayout, SplitLane } from './split-block.ts';

const LANE_LABELS: Record<SplitLane, string> = {
  first: 'First lane',
  second: 'Second lane',
  third: 'Third lane',
};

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
  element.className = config.theme.splitLane ?? 'min-w-0 px-3 py-2';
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
