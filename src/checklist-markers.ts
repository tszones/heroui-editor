import type { LexicalEditor } from 'lexical';
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import {
  markerOffset,
  markerSize,
  markerTop,
} from './checklist-checkbox-visual.tsx';
import { isMoving } from './motion.ts';

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface ChecklistMarker {
  id: number;
  checked: boolean;
  left: number;
  top: number;
}

type IdOf = (element: HTMLElement) => number;
type SetId = (next: number | null) => void;

function markerPosition(
  item: HTMLLIElement,
  layer: DOMRect,
  rect: DOMRect
): Pick<ChecklistMarker, 'left' | 'top'> {
  const { direction, paddingTop } = getComputedStyle(item);
  const rtl = direction === 'rtl';
  const padding = Number.parseFloat(paddingTop) || 0;
  return {
    left: rtl
      ? rect.right - layer.left - markerSize + markerOffset
      : rect.left - layer.left + markerOffset,
    top: rect.top - layer.top + padding + markerTop + markerOffset,
  };
}

function sameMarkers(
  previous: readonly ChecklistMarker[],
  next: readonly ChecklistMarker[]
): boolean {
  if (previous.length !== next.length) return false;
  return previous.every((item, index) => {
    const other = next[index];
    return (
      other !== undefined &&
      item.id === other.id &&
      item.checked === other.checked &&
      item.left === other.left &&
      item.top === other.top
    );
  });
}

const checkItemSelector = 'li[data-editor-checklist-item]';

function checkedOf(item: HTMLElement): boolean {
  return (
    item
      .querySelector(':scope > [data-editor-listitem-checkbox]')
      ?.getAttribute('aria-checked') === 'true'
  );
}

function markOverlayItems(root: HTMLElement, marked: boolean) {
  for (const item of root.querySelectorAll<HTMLLIElement>(checkItemSelector)) {
    if (marked) item.dataset.editorChecklistOverlay = 'true';
    else delete item.dataset.editorChecklistOverlay;
  }
}

function readMarkers(
  editor: LexicalEditor,
  layer: HTMLElement,
  idOf: IdOf
): ChecklistMarker[] {
  const root = editor.getRootElement();
  if (!root) return [];
  const items = root.querySelectorAll<HTMLLIElement>(checkItemSelector);
  if (items.length === 0) return [];
  const layerRect = layer.getBoundingClientRect();
  const next: ChecklistMarker[] = [];
  for (const item of items) {
    item.dataset.editorChecklistOverlay = 'true';
    const rect = item.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    next.push({
      id: idOf(item),
      checked: checkedOf(item),
      ...markerPosition(item, layerRect, rect),
    });
  }
  return next;
}

function observeLayout(
  root: HTMLElement,
  layer: HTMLElement,
  schedule: () => void
): () => void {
  const observer = new MutationObserver(schedule);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ['aria-checked', 'class', 'dir', 'role', 'style'],
    characterData: true,
    childList: true,
    subtree: true,
  });
  const resizeObserver = new ResizeObserver(schedule);
  resizeObserver.observe(layer);
  resizeObserver.observe(root);
  window.addEventListener('resize', schedule);
  return () => {
    observer.disconnect();
    resizeObserver.disconnect();
    window.removeEventListener('resize', schedule);
  };
}

function trackInteraction(
  root: HTMLElement,
  idOf: IdOf,
  setHoveredId: SetId,
  setFocusedId: SetId
): () => void {
  let frame = 0;
  const syncFocus = () => {
    const active = root
      .querySelector<HTMLElement>(
        `${checkItemSelector}:focus-visible, ${checkItemSelector} > [data-editor-listitem-checkbox]:focus-visible`
      )
      ?.closest<HTMLLIElement>(checkItemSelector);
    setFocusedId(active ? idOf(active) : null);
  };
  const onFocus = () => {
    if (frame !== 0) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      syncFocus();
    });
  };
  const onPointerOver = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const item = target.closest<HTMLLIElement>(checkItemSelector);
    setHoveredId(item && root.contains(item) ? idOf(item) : null);
  };
  const onPointerLeave = () => setHoveredId(null);
  root.addEventListener('focusin', onFocus);
  root.addEventListener('focusout', onFocus);
  root.addEventListener('pointerover', onPointerOver);
  root.addEventListener('pointerleave', onPointerLeave);
  return () => {
    root.removeEventListener('focusin', onFocus);
    root.removeEventListener('focusout', onFocus);
    root.removeEventListener('pointerover', onPointerOver);
    root.removeEventListener('pointerleave', onPointerLeave);
    if (frame !== 0) cancelAnimationFrame(frame);
  };
}

export function useChecklistMarkers(
  editor: LexicalEditor,
  layerRef: RefObject<HTMLDivElement | null>,
  editable: boolean
) {
  const idsRef = useRef(new WeakMap<HTMLElement, number>());
  const nextIdRef = useRef(1);
  const frameRef = useRef(0);
  const [markers, setMarkers] = useState<ChecklistMarker[]>([]);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [focusedId, setFocusedId] = useState<number | null>(null);

  const idOf = useCallback((element: HTMLElement) => {
    let id = idsRef.current.get(element);
    if (id === undefined) {
      id = nextIdRef.current++;
      idsRef.current.set(element, id);
    }
    return id;
  }, []);
  const setHovered = useCallback(
    (next: number | null) =>
      setHoveredId((previous) => (previous === next ? previous : next)),
    []
  );
  const setFocused = useCallback(
    (next: number | null) =>
      setFocusedId((previous) => (previous === next ? previous : next)),
    []
  );
  const collect = useCallback(() => {
    const layer = layerRef.current;
    const next = layer ? readMarkers(editor, layer, idOf) : [];
    setMarkers((previous) => (sameMarkers(previous, next) ? previous : next));
  }, [editor, idOf, layerRef]);
  const schedule = useCallback(() => {
    if (frameRef.current !== 0) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      // Paint the marks in the same frame as the lines they belong to.
      flushSync(collect);
      if (isMoving(editor.getRootElement())) schedule();
    });
  }, [collect, editor]);

  useIsomorphicLayoutEffect(() => {
    const root = editor.getRootElement();
    const layer = layerRef.current;
    if (!root || !layer) return;
    if (!editable) {
      setHovered(null);
      setFocused(null);
    }
    markOverlayItems(root, true);
    schedule();
    const stopLayout = observeLayout(root, layer, schedule);
    const stopInteraction = trackInteraction(
      root,
      idOf,
      setHovered,
      setFocused
    );
    const unregisterUpdate = editor.registerUpdateListener(schedule);
    if (typeof document.fonts?.ready?.then === 'function')
      void document.fonts.ready.then(schedule);
    return () => {
      stopLayout();
      stopInteraction();
      markOverlayItems(root, false);
      unregisterUpdate();
      if (frameRef.current !== 0) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
  }, [editor, editable, idOf, layerRef, schedule, setFocused, setHovered]);

  return { markers, hoveredId, focusedId };
}
