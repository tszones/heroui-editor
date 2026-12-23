import type { EditorConfig, LexicalEditor } from 'lexical';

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

type LaneLabels = Record<SplitLane | 'title', string>;

const labelsOf = new WeakMap<LexicalEditor, LaneLabels>();

function labelLane(element: HTMLElement, labels: LaneLabels | undefined) {
  const name = element.dataset.laneName as keyof LaneLabels | undefined;
  if (name && labels) element.setAttribute('aria-label', labels[name]);
}

/** Names the lanes for screen readers, also those already on the page. */
export function setLaneLabels(editor: LexicalEditor, labels: LaneLabels) {
  labelsOf.set(editor, labels);
  const lanes = editor
    .getRootElement()
    ?.querySelectorAll<HTMLElement>('[data-lane-name]');
  for (const lane of lanes ?? []) labelLane(lane, labels);
}

/** A column without a frame needs no room between text and frame. */
export const plainLaneClass = 'min-w-0 wrap-anywhere';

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

/**
 * Firefox gives a clicked title the focus instead of the editor. Once the caret
 * leaves the title nothing has the focus, and typing does nothing.
 */
function keepFocusInEditor(title: HTMLElement) {
  const page = title.ownerDocument;
  // On release, because the caret is only in its place after the press.
  const release = () => {
    if (page.activeElement === title && title.isContentEditable)
      title
        .closest<HTMLElement>('[data-lexical-editor]')
        ?.focus({ preventScroll: true });
  };
  title.addEventListener('mousedown', () =>
    page.addEventListener('mouseup', release, { once: true })
  );
}

export function createLaneDOM(
  config: EditorConfig,
  editor: LexicalEditor,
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
      ? plainLaneClass
      : (config.theme.splitLane ?? 'min-w-0 px-3 py-2');
  if (title) element.classList.add('font-semibold');
  if (element.tagName === 'SUMMARY') {
    element.classList.add('cursor-pointer', '[&>p:first-child]:inline');
    element.addEventListener('click', (event) => {
      if (event.target !== element && element.isContentEditable)
        event.preventDefault();
    });
    keepFocusInEditor(element);
  }
  element.setAttribute('data-split-lane', lane);
  // What follows a title needs no name: it is the content.
  const isContent = !title && (layout === 'card' || layout === 'collapsible');
  if (element.tagName !== 'SUMMARY' && !isContent) {
    element.setAttribute('role', 'group');
    element.dataset.laneName = title ? 'title' : lane;
    labelLane(element, labelsOf.get(editor));
  }
  return element;
}
