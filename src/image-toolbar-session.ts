import type { NodeKey } from 'lexical';
import type { ImageToolbarView } from './image-field-request.ts';
import { isTouchScreen } from './platform.ts';
import {
  type PlacementInput,
  placeSelectionToolbar,
  type SelectionToolbarPlacement,
  type SelectionToolbarSide,
  type ToolbarPosition,
} from './selection-toolbar-geometry.ts';
import {
  type PlacementOptions,
  readPlacementInput,
} from './selection-toolbar-measure.ts';

/** `inside` is a top corner of the picture, chosen with `align`. */
export type ImageToolbarPlacement = SelectionToolbarPlacement | 'inside';
export type ImageToolbarSide = SelectionToolbarSide | 'inside';

export interface ImageToolbarPosition extends Omit<ToolbarPosition, 'side'> {
  side: ImageToolbarSide;
}

export interface ImageToolbarOptions
  extends Omit<PlacementOptions, 'placement'> {
  placement: ImageToolbarPlacement;
  /** Stay open for the selected image while focus is elsewhere. */
  keepOpen: boolean;
}

export interface ImageToolbarSnapshot {
  open: boolean;
  /** The selected image. It stays set while the toolbar fades out. */
  key: NodeKey | null;
  view: ImageToolbarView;
  position: ImageToolbarPosition | null;
  availableWidth: number;
}

export const closedImageToolbar: ImageToolbarSnapshot = {
  open: false,
  key: null,
  view: 'tools',
  position: null,
  availableWidth: Number.POSITIVE_INFINITY,
};

/** Below the picture the toolbar would cover the caption, so both count. */
export function pictureAndCaption(picture: Element): DOMRect {
  const { left, top, width, height } = picture.getBoundingClientRect();
  const caption = picture.nextElementSibling?.getBoundingClientRect();
  const bottom = Math.max(top + height, caption?.height ? caption.bottom : 0);
  return new DOMRect(left, top, width, bottom - top);
}

const INSET = 8;
/** Narrower pictures have no room for the controls that phones get. */
const NARROWEST = { fine: 256, coarse: 336 };

/** The corner stays in sight while a tall picture scrolls past. */
function placeInside(input: PlacementInput): ImageToolbarPosition {
  const { rect, panel, area, align, rtl } = input;
  const lowest = rect.bottom - panel.height - INSET;
  const top = Math.min(Math.max(rect.top, area.top) + INSET, lowest);
  const atLeft = rect.left + INSET;
  const atRight = rect.right - panel.width - INSET;
  const centered = rect.left + (rect.width - panel.width) / 2;
  const left =
    align === 'start' || align === 'end'
      ? (align === 'start') === rtl
        ? atRight
        : atLeft
      : centered;
  return { top: Math.max(top, rect.top), left, side: 'inside' };
}

/** Where the toolbar goes, and how wide it may be there. */
export function placeImageToolbar(
  options: ImageToolbarOptions,
  root: HTMLElement,
  panel: HTMLElement,
  picture: Element
): Pick<ImageToolbarSnapshot, 'position' | 'availableWidth'> {
  const { placement } = options;
  const box = picture.getBoundingClientRect();
  const isInside =
    placement === 'inside' &&
    box.width >= (isTouchScreen() ? NARROWEST.coarse : NARROWEST.fine);
  const input = readPlacementInput(
    { ...options, placement: placement === 'inside' ? 'auto' : placement },
    root,
    panel,
    isInside ? box : pictureAndCaption(picture)
  );
  const place = isInside ? placeInside : placeSelectionToolbar;
  const { left, right } = input.area;
  return {
    position: panel.childElementCount ? place(input) : null,
    availableWidth: (isInside ? box.width : right - left) - 2 * INSET,
  };
}

export function sameImageToolbar(
  a: ImageToolbarSnapshot,
  b: ImageToolbarSnapshot
): boolean {
  return (
    a.open === b.open &&
    a.key === b.key &&
    a.view === b.view &&
    a.availableWidth === b.availableWidth &&
    a.position?.top === b.position?.top &&
    a.position?.left === b.position?.left &&
    a.position?.side === b.position?.side
  );
}
