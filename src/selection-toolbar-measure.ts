import { createDOMRange } from '@lexical/selection';
import { $isTableCellNode, $isTableSelection } from '@lexical/table';
import { $getSelection, $isRangeSelection, type LexicalEditor } from 'lexical';
import { isTouchScreen } from './platform.ts';
import type {
  Area,
  PlacementInput,
  SelectionToolbarAlign,
  SelectionToolbarPlacement,
} from './selection-toolbar-geometry.ts';

function union(rects: DOMRect[]): DOMRect | null {
  const shown = rects.filter((rect) => rect.width > 0 || rect.height > 0);
  if (shown.length === 0) return null;
  const left = Math.min(...shown.map((rect) => rect.left));
  const top = Math.min(...shown.map((rect) => rect.top));
  const right = Math.max(...shown.map((rect) => rect.right));
  const bottom = Math.max(...shown.map((rect) => rect.bottom));
  return new DOMRect(left, top, right - left, bottom - top);
}

/** DOM range of the Lexical selection. Must run inside a read. */
export function $selectionRange(editor: LexicalEditor): Range | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || selection.isCollapsed()) return null;
  const { anchor, focus } = selection;
  return createDOMRange(
    editor,
    anchor.getNode(),
    anchor.offset,
    focus.getNode(),
    focus.offset
  );
}

/**
 * Viewport bounds of the selection. It comes from the editor state, so it
 * survives focus moving into the toolbar or one of its menus.
 */
export function readSelectionRect(editor: LexicalEditor): DOMRect | null {
  return editor.read(() => {
    const selection = $getSelection();
    if ($isTableSelection(selection)) {
      const cells = selection
        .getNodes()
        .filter($isTableCellNode)
        .flatMap((cell) => {
          const element = editor.getElementByKey(cell.getKey());
          return element ? [element.getBoundingClientRect()] : [];
        });
      return union(cells);
    }
    const range = $selectionRange(editor);
    return range && range.toString() !== ''
      ? union([...range.getClientRects()])
      : null;
  });
}

/** Top of a toolbar resting on the on-screen keyboard, if there is one. */
export const dockedTop = () =>
  document
    .querySelector('[data-toolbar-bar][data-docked]')
    ?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;

const isPinned = (element: Element) =>
  /fixed|sticky/.test(getComputedStyle(element).position);

const ownOverlays =
  '[data-editor-overlay], [data-editor-floating-toolbar], [data-editor-slash-popover], [data-docked]';

/** Bottom edge of a host bar that stays at the top while the page scrolls. */
function pinnedBottom(root: HTMLElement, top: number): number {
  const box = root.getBoundingClientRect();
  const x = (Math.max(box.left, 0) + Math.min(box.right, innerWidth)) / 2;
  let bottom = top;
  for (const offset of [4, 28, 56]) {
    for (const hit of document.elementsFromPoint(x, top + offset)) {
      // Everything from here down is the page the document belongs to.
      if (hit.contains(root) || root.contains(hit)) break;
      if (hit.closest(ownOverlays)) continue;
      let bar: Element | null = hit;
      while (bar && !bar.contains(root) && !isPinned(bar))
        bar = bar.parentElement;
      if (!bar || bar.contains(root)) continue;
      const rect = bar.getBoundingClientRect();
      if (rect.height < innerHeight / 3) bottom = Math.max(bottom, rect.bottom);
    }
  }
  return bottom;
}

/** Lower edge of the window, above the on-screen keyboard. */
function windowBottom(): number {
  const viewport = window.visualViewport;
  return (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight);
}

/** The window without the host's fixed bar and the on-screen keyboard. */
export function readWindowArea(root: HTMLElement): Area {
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const left = viewport?.offsetLeft ?? 0;
  return {
    top: pinnedBottom(root, top),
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
export function readScreenArea(root: HTMLElement): Area {
  const area = readWindowArea(root);
  return { ...area, bottom: Math.min(area.bottom, dockedTop()) };
}

/** Visible part of the document: its scroller, minus the editor's own toolbar. */
export function readVisibleArea(
  root: HTMLElement,
  panel: HTMLElement | null,
  /** The panel takes the place of a toolbar resting on the keyboard. */
  overDock = false
): Area {
  const area = overDock ? readWindowArea(root) : readScreenArea(root);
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
  const top = Math.max(pinnedBottom(root, 0), box?.top ?? 0);
  const bottom = Math.min(
    window.innerHeight,
    box?.bottom ?? window.innerHeight
  );
  return rect.bottom <= top || rect.top >= bottom;
}

export interface PlacementOptions {
  placement: SelectionToolbarPlacement;
  align: SelectionToolbarAlign;
  /** Render inside this element instead of at the document root. */
  container: HTMLElement | null;
}

/**
 * Down to the keyboard, unless the container itself is still below that. Runs
 * on every frame of a scroll, so it must not look for the host's bar.
 */
function shownHeight(panel: HTMLElement, box: DOMRect) {
  const shown = windowBottom() - box.top;
  return shown < panel.offsetHeight + 16
    ? box.height
    : Math.min(box.height, shown);
}

/** Everything the placement needs, in the coordinates of the container. */
export function readPlacementInput(
  { container, placement, align }: PlacementOptions,
  root: HTMLElement,
  panel: HTMLElement,
  rect: DOMRect
): PlacementInput {
  const touch = isTouchScreen();
  const box = container?.getBoundingClientRect();
  const local = (value: DOMRect) =>
    box && container
      ? new DOMRect(
          value.left - box.left - container.clientLeft,
          value.top - box.top - container.clientTop,
          value.width,
          value.height
        )
      : value;
  const floats = placement === 'auto' || placement === 'below';
  const frame = floats ? root : (root.closest('[data-editor-frame]') ?? root);
  return {
    placement: floats && touch ? 'screen' : placement,
    align,
    rect: local(rect),
    // Layout size: the opening animation scales the panel.
    panel: { width: panel.offsetWidth, height: panel.offsetHeight },
    area: box
      ? {
          top: 0,
          left: 0,
          right: box.width,
          bottom: touch ? shownHeight(panel, box) : box.height,
        }
      : readVisibleArea(root, panel, touch),
    ceiling: box ? 0 : readWindowArea(root).top,
    frame: local(frame.getBoundingClientRect()),
    gap: touch ? 28 : 8,
    rtl: getComputedStyle(root).direction === 'rtl',
  };
}
