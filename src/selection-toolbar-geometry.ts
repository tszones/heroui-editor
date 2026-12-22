import {
  type FloatingAnchor,
  type FloatingPanelSize,
  placeFloatingPanel,
} from './floating-toolbar-position.ts';

/**
 * Where the toolbar sits. `auto` is above the selection, below it when there
 * is no room or on a touch screen. `side` is a rail beside the document, and
 * `dock` fills the visible bottom edge of the editor.
 */
export type SelectionToolbarPlacement = 'auto' | 'below' | 'side' | 'dock';
/** Horizontal reference for `auto` and `below`. */
export type SelectionToolbarAlign = 'frame' | 'start' | 'center' | 'end';
export type SelectionToolbarSide = 'above' | 'below' | 'side' | 'dock';

export interface Area {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface ToolbarPosition {
  top: number;
  left: number;
  width?: number;
  side: SelectionToolbarSide;
  /** Middle of the selection, measured from the toolbar's left edge. */
  anchorX?: number;
}

const GAP = 8;
const MARGIN = 8;
/** Touch selections have drag handles below the text. */
export const TOUCH_GAP = 28;
/** Largest gap a toolbar may keep after the text under it changed height. */
const HOLD_GAP = 44;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, Math.max(min, max)));

function alignedLeft(
  align: SelectionToolbarAlign,
  rect: DOMRect,
  width: number,
  rtl: boolean
): number {
  if (align === 'center') return rect.left + rect.width / 2 - width / 2;
  return (align === 'start') === rtl ? rect.right - width : rect.left;
}

function floatPosition(input: PlacementInput): ToolbarPosition {
  const { rect, panel, area, frame, align, gap } = input;
  const anchor: FloatingAnchor = {
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    width: Math.max(rect.width, 1),
    frame: { left: frame.left, width: frame.width },
  };
  const viewport = {
    width: area.right,
    height: area.bottom,
    topInset: area.top,
  };
  const centered = placeFloatingPanel(anchor, panel, viewport);
  const left = clamp(
    align === 'frame' && centered
      ? centered.left
      : alignedLeft(
          align === 'frame' ? 'center' : align,
          rect,
          panel.width,
          input.rtl
        ),
    area.left + MARGIN,
    area.right - panel.width - MARGIN
  );
  const anchorX = Math.round(
    clamp(rect.left + rect.width / 2 - left, MARGIN, panel.width - MARGIN)
  );
  const above = rect.top - GAP - panel.height;
  const below = rect.bottom + gap;
  const fitsAbove = above >= area.top + MARGIN;
  const fitsBelow = below + panel.height <= area.bottom - MARGIN;
  if (input.placement === 'below' ? fitsBelow : fitsBelow && !fitsAbove)
    return { top: below, left, side: 'below', anchorX };
  if (fitsAbove) return { top: above, left, side: 'above', anchorX };
  // The selection fills the screen: stay on its first visible line.
  return {
    top: clamp(
      area.top + MARGIN,
      area.top + MARGIN,
      area.bottom - panel.height - MARGIN
    ),
    left,
    side: 'above',
  };
}

function sidePosition({
  rect,
  panel,
  area,
  frame,
  rtl,
}: PlacementInput): ToolbarPosition {
  const outside = rtl ? frame.left - GAP - panel.width : frame.right + GAP;
  const inside = rtl ? frame.left + GAP : frame.right - panel.width - GAP;
  const fits = rtl
    ? outside >= area.left + MARGIN
    : outside + panel.width <= area.right - MARGIN;
  return {
    top: clamp(
      rect.top + Math.min(rect.height, 48) / 2 - panel.height / 2,
      area.top + MARGIN,
      area.bottom - panel.height - MARGIN
    ),
    left: fits ? outside : inside,
    side: 'side',
  };
}

function dockPosition({
  rect,
  panel,
  area,
  frame,
}: PlacementInput): ToolbarPosition {
  const left = Math.max(frame.left, area.left);
  const width = Math.min(frame.right, area.right) - left;
  const top = Math.min(frame.bottom, area.bottom) - panel.height;
  // Never sit on the selected words: a selection down there moves the bar up.
  const covers = rect.bottom > top && rect.top < top + panel.height;
  return {
    top: covers ? Math.max(frame.top, area.top) : top,
    left,
    width,
    side: 'dock',
  };
}

export interface PlacementInput {
  placement: SelectionToolbarPlacement;
  align: SelectionToolbarAlign;
  rect: DOMRect;
  panel: FloatingPanelSize;
  area: Area;
  frame: DOMRect;
  gap: number;
  rtl: boolean;
}

export function placeSelectionToolbar(input: PlacementInput): ToolbarPosition {
  if (input.placement === 'side') return sidePosition(input);
  if (input.placement === 'dock') return dockPosition(input);
  return floatPosition(input);
}

/**
 * Changing a paragraph into a heading moves the text a little. Keep the
 * toolbar where the pointer already is while it neither covers the selection
 * nor drifts away from it.
 */
export function canHold(
  current: ToolbarPosition,
  { rect, panel, area }: PlacementInput
): boolean {
  if (current.side !== 'above' && current.side !== 'below') return false;
  const bottom = current.top + panel.height;
  const distance =
    current.side === 'above' ? rect.top - bottom : current.top - rect.bottom;
  return (
    distance >= 2 &&
    distance <= HOLD_GAP &&
    current.top >= area.top &&
    bottom <= area.bottom &&
    current.left + panel.width <= area.right - MARGIN
  );
}
