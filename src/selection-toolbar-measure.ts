import { createDOMRange } from '@lexical/selection';
import { $isTableCellNode, $isTableSelection } from '@lexical/table';
import { $getSelection, $isRangeSelection, type LexicalEditor } from 'lexical';
import { pinnedHeaderEnd } from './pinned-bars.ts';
import { isTouchScreen } from './platform.ts';
import type {
  PlacementInput,
  SelectionToolbarAlign,
  SelectionToolbarPlacement,
} from './selection-toolbar-geometry.ts';
import {
  isOutOfView,
  isTooShort,
  readVisibleArea,
  readWindowArea,
  windowBottom,
} from './window-area.ts';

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

export interface PlacementOptions {
  placement: SelectionToolbarPlacement;
  align: SelectionToolbarAlign;
  /** Render inside this element instead of at the document root. */
  container: HTMLElement | null;
}

/** Room for the toolbar. It leaves the header of a long table free. */
function readToolbarArea(
  root: HTMLElement,
  panel: HTMLElement,
  touch: boolean
) {
  const area = readVisibleArea(root, panel, touch);
  return { ...area, top: Math.max(area.top, pinnedHeaderEnd(root)) };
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
      : readToolbarArea(root, panel, touch),
    ceiling: box ? 0 : readWindowArea(root).top,
    frame: local(frame.getBoundingClientRect()),
    gap: touch ? 28 : 8,
    rtl: getComputedStyle(root).direction === 'rtl',
  };
}

/** The text is scrolled away, or the space above a keyboard is too short. */
export function hasNoRoom(
  root: HTMLElement,
  rect: Parameters<typeof isOutOfView>[1],
  writing: boolean,
  keepOpen: boolean
): boolean {
  if (isOutOfView(root, rect, keepOpen)) return true;
  return writing && isTooShort(readWindowArea(root));
}
