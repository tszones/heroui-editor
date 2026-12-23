import type { LexicalEditor } from 'lexical';
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  useCallback,
  useContext,
  useState,
} from 'react';
import { cn } from './cn.ts';
import { registerPanel } from './editor-panel-focus.ts';
import { renderFloatingToolbarPortal } from './floating-toolbar-portal.ts';
import { useOverlayRoot } from './overlay-root.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { withKnownBars } from './pinned-bars.ts';
import { followScroll, watchReach } from './scroll-reach.ts';
import {
  placeSelectionToolbar,
  type SelectionToolbarAlign,
  type ToolbarPosition,
} from './selection-toolbar-geometry.ts';
import { readPlacementInput } from './selection-toolbar-measure.ts';
import { useLatest } from './use-latest.ts';
import { isOutOfView } from './window-area.ts';

/** `over` covers the words, for editing them in place. */
export type AnchoredPlacement = 'above' | 'below' | 'over';

type Place = Pick<ToolbarPosition, 'top' | 'left' | 'side'> & {
  /** Room between the edges of the screen or the container. */
  maxWidth: number;
};

export interface AnchoredPanelProps
  extends Omit<ComponentPropsWithoutRef<'section'>, 'style'> {
  editor: LexicalEditor;
  /** Changes when the panel belongs to other words. */
  anchorId: string;
  /** Viewport bounds of the words. */
  getRect: () => DOMRect | null;
  placement?: AnchoredPlacement;
  align?: SelectionToolbarAlign;
  /** Escape inside the panel. */
  onEscape: () => void;
  /** The words scrolled out of the part of the document one can see. */
  onOutOfView?: () => void;
}

interface Options {
  getRect: () => DOMRect | null;
  placement: AnchoredPlacement;
  align: SelectionToolbarAlign;
  container: HTMLElement | null;
}

function readPlace(
  root: HTMLElement,
  panel: HTMLElement,
  rect: DOMRect,
  { placement, align, container }: Options
): Place {
  const input = readPlacementInput(
    { placement: placement === 'above' ? 'auto' : 'below', align, container },
    root,
    panel,
    rect
  );
  const beside = placeSelectionToolbar(input);
  const { left, side } = beside;
  const maxWidth = input.area.right - input.area.left - 16;
  if (placement !== 'over') return { top: beside.top, left, side, maxWidth };
  const middle = input.rect.top + input.rect.height / 2;
  const top = Math.max(input.area.top + 8, middle - input.panel.height / 2);
  return { top, left, side, maxWidth };
}

/** Follows the words while they move, for example because the page scrolls. */
function follow(
  editor: LexicalEditor,
  panel: HTMLElement,
  options: { readonly current: Options & { onOutOfView?: () => void } },
  onPlace: (place: Place) => void
) {
  let frame = 0;
  const place = () => {
    frame = 0;
    const root = editor.getRootElement();
    const rect = options.current.getRect();
    if (!root || !rect) return;
    const { container, onOutOfView } = options.current;
    if (!container && isOutOfView(root, rect)) onOutOfView?.();
    else onPlace(readPlace(root, panel, rect, options.current));
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(() => withKnownBars(place));
  };
  const events = new AbortController();
  const listener = { signal: events.signal, capture: true, passive: true };
  followScroll({
    root: () => editor.getRootElement(),
    isMovedBy: watchReach(() => options.current.container),
    follow: schedule,
    signal: events.signal,
  });
  window.addEventListener('resize', schedule, listener);
  window.visualViewport?.addEventListener('resize', schedule, listener);
  const resize = new ResizeObserver(schedule);
  resize.observe(panel);
  const unregister = editor.registerUpdateListener(schedule);
  schedule();
  return () => {
    cancelAnimationFrame(frame);
    events.abort();
    resize.disconnect();
    unregister();
  };
}

const samePlace = (a: Place | null, b: Place) =>
  a?.top === b.top &&
  a.left === b.left &&
  a.side === b.side &&
  a.maxWidth === b.maxWidth;

/** A floating panel next to words of the document. */
export function AnchoredPanel({
  editor,
  anchorId,
  getRect,
  placement = 'below',
  align = 'start',
  onEscape,
  onOutOfView,
  className,
  ...props
}: AnchoredPanelProps) {
  const { container } = useContext(OverlayContext);
  const documentRoot = useOverlayRoot(editor);
  const [place, setPlace] = useState<Place | null>(null);
  const options = useLatest({
    getRect,
    placement,
    align,
    container,
    onOutOfView,
    onEscape,
  });
  const attach = useCallback(
    (panel: HTMLElement | null) => {
      if (!panel) return;
      const unregister = registerPanel(editor, panel, () =>
        options.current.onEscape()
      );
      const stop = follow(editor, panel, options, (next) =>
        setPlace((current) => (samePlace(current, next) ? current : next))
      );
      return () => {
        stop();
        unregister();
      };
    },
    [editor, options, anchorId]
  );
  const style: CSSProperties = {
    top: place?.top ?? 0,
    left: place?.left ?? 0,
    maxWidth: place?.maxWidth,
    visibility: place ? undefined : 'hidden',
  };
  return renderFloatingToolbarPortal(
    container ?? documentRoot,
    <section
      {...props}
      ref={attach}
      tabIndex={-1}
      data-editor-overlay=""
      data-side={place?.side}
      className={cn(
        container ? 'absolute' : 'fixed',
        'z-50 outline-none',
        className
      )}
      style={style}
    />
  );
}
