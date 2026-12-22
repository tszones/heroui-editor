/** Viewport-space rectangle of the current selection. */
export interface FloatingAnchor {
  top: number;
  bottom: number;
  left: number;
  width: number;
  /** Editor surface bounds. When present, horizontal placement stays centered on it. */
  frame?: { left: number; width: number };
}

export interface FloatingPanelSize {
  width: number;
  height: number;
}

export interface FloatingViewport {
  width: number;
  height: number;
  /** Space taken by a host toolbar at the top of the window. */
  topInset?: number;
}

export interface FloatingPlacement {
  top: number;
  left: number;
}

/** Distance between the selection and the panel. */
const GAP = 8;
/** Distance kept from the window edge and from the host toolbar. */
const MARGIN = 8;

/**
 * Places a panel next to a selection: above when there is room, otherwise
 * below. Returns null when neither side fits, so the caller hides the panel
 * instead of drawing it over the text or under the host toolbar.
 */
export function placeFloatingPanel(
  anchor: FloatingAnchor,
  panel: FloatingPanelSize,
  viewport: FloatingViewport
): FloatingPlacement | null {
  if (anchor.width === 0) return null;

  const minTop = Math.max(0, viewport.topInset ?? 0) + MARGIN;
  const maxBottom = viewport.height - MARGIN;
  const above = anchor.top - GAP - panel.height;
  const below = anchor.bottom + GAP;

  let top: number;
  if (above >= minTop) {
    top = above;
  } else if (below + panel.height <= maxBottom) {
    top = below;
  } else {
    return null;
  }

  const center = anchor.frame
    ? anchor.frame.left + anchor.frame.width / 2
    : anchor.left + anchor.width / 2;
  const preferred = center - panel.width / 2;
  const viewportMin = MARGIN;
  const viewportMax = viewport.width - panel.width - MARGIN;
  let minLeft = viewportMin;
  let maxLeft = viewportMax;
  if (anchor.frame) {
    minLeft = Math.max(viewportMin, anchor.frame.left);
    maxLeft = Math.min(
      viewportMax,
      anchor.frame.left + anchor.frame.width - panel.width
    );
  }
  const left =
    maxLeft <= minLeft
      ? viewportMax <= viewportMin
        ? MARGIN
        : Math.min(Math.max(preferred, viewportMin), viewportMax)
      : Math.min(Math.max(preferred, minLeft), maxLeft);

  return { top, left };
}

/**
 * A caret moving within one line should not chase the panel across the screen,
 * so a sub-threshold move keeps the current position.
 */
export const FLOATING_MOVE_THRESHOLD = 16;

export function movedBeyondThreshold(
  current: FloatingPlacement | null,
  next: FloatingPlacement | null
): boolean {
  if (!current || !next) return current !== next;
  return (
    Math.abs(current.top - next.top) >= FLOATING_MOVE_THRESHOLD ||
    Math.abs(current.left - next.left) >= FLOATING_MOVE_THRESHOLD
  );
}
