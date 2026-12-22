import type { Area } from './selection-toolbar-geometry.ts';

export type SlashMenuPlacement = 'caret' | 'center' | 'bottom';

export interface SlashPlacementInput {
  placement: SlashMenuPlacement;
  caret: { left: number; right: number; top: number; bottom: number };
  panel: { width: number; height: number };
  area: Area;
  rtl: boolean;
  /** Side chosen when the menu opened; it only changes if that side is full. */
  side?: SlashMenuSide;
}

export type SlashMenuSide = 'above' | 'below';

export interface SlashMenuPosition {
  side: SlashMenuSide;
  left: number;
  /** Distance from the top of the area, or from its bottom when `above`. */
  offset: number;
  maxHeight: number;
}

const EDGE = 8;
const GAP = 6;
const ROOM = 200;

function pickSide(
  height: number,
  above: number,
  below: number,
  held?: SlashMenuSide
): SlashMenuSide {
  if (held === 'above' && above >= ROOM) return held;
  if (held === 'below' && below >= ROOM) return held;
  return below < height && above > below ? 'above' : 'below';
}

export function placeSlashMenu(input: SlashPlacementInput): SlashMenuPosition {
  const { placement, caret, panel, area, rtl, side: held } = input;
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  if (placement === 'center')
    return {
      side: 'below',
      left: area.left + Math.max(EDGE, (width - panel.width) / 2),
      offset: Math.round(height * 0.16),
      maxHeight: Math.round(height * 0.7),
    };
  if (placement === 'bottom')
    return {
      side: 'above',
      left: area.left + EDGE,
      offset: EDGE,
      maxHeight: Math.round(height * 0.5),
    };
  const above = caret.top - area.top - GAP - EDGE;
  const below = area.bottom - caret.bottom - GAP - EDGE;
  const side = pickSide(panel.height, above, below, held);
  const start = rtl ? caret.right - panel.width : caret.left;
  const furthest = area.right - panel.width - EDGE;
  return {
    side,
    left: Math.max(area.left + EDGE, Math.min(start, furthest)),
    offset:
      side === 'below'
        ? caret.bottom + GAP - area.top
        : area.bottom - caret.top + GAP,
    maxHeight: Math.max(0, side === 'below' ? below : above),
  };
}

export type MenuDirection = 'up' | 'down' | 'left' | 'right';

export type OptionRect = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

const sameRow = (a: OptionRect, b: OptionRect) =>
  a.top < b.bottom - 1 && b.top < a.bottom - 1;

const centerX = (rect: OptionRect) => (rect.left + rect.right) / 2;

/** Nearest option in the row above or below; `null` at the edge. */
function vertical(rects: readonly OptionRect[], from: number, down: boolean) {
  const current = rects[from];
  let best: number | null = null;
  let bestRow = Number.POSITIVE_INFINITY;
  let bestColumn = Number.POSITIVE_INFINITY;
  rects.forEach((rect, index) => {
    if (!current || index === from || sameRow(rect, current)) return;
    const row = down ? rect.top - current.top : current.top - rect.top;
    if (row <= 0) return;
    const column = Math.abs(centerX(rect) - centerX(current));
    if (row > bestRow + 1 || (row >= bestRow - 1 && column >= bestColumn))
      return;
    best = index;
    bestRow = row;
    bestColumn = column;
  });
  return best;
}

/**
 * Next option for an arrow key, read from where the options are on screen, so
 * a list, a grid and grouped columns need no settings. `null`: the menu has no
 * use for the key.
 */
export function nextOption(
  rects: readonly OptionRect[],
  from: number,
  direction: MenuDirection,
  rtl = false
): number | null {
  const current = rects[from];
  if (!current) return rects.length ? 0 : null;
  const last = rects.length - 1;
  if (direction === 'up' || direction === 'down') {
    const down = direction === 'down';
    // Without layout the document order is all there is.
    if (rects.every((rect) => rect.top === rect.bottom))
      return Math.max(0, Math.min(last, from + (down ? 1 : -1)));
    return vertical(rects, from, down) ?? from;
  }
  const inRow = rects.some(
    (rect, index) => index !== from && sameRow(rect, current)
  );
  if (!inRow) return null;
  const forward = (direction === 'right') !== rtl;
  return Math.max(0, Math.min(last, from + (forward ? 1 : -1)));
}
