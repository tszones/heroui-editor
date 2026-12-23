import type { LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useCallback, useRef } from 'react';
import type { Box } from './block-boxes.ts';
import { useBlockDrag } from './block-drag.tsx';
import { moveBlocks } from './block-edit.ts';
import { useGutterEvents } from './block-events.ts';
import { focusDocument, watchBlockFocus } from './block-focus.ts';
import { BlockGutter } from './block-gutter.tsx';
import { useBlockHover } from './block-hover.ts';
import { bindBlockMarquee } from './block-marquee.ts';
import { useBlockMenuHost } from './block-menu-host.tsx';
import { getBlockSelection, selectBlocks } from './block-selection.ts';
import { registerBlockSelection } from './block-selection-keys.ts';
import { useBlockSelectionLayer } from './block-selection-layer.tsx';
import { selectImage } from './image-block-select.ts';
import { useImageInsertion } from './image-insert.tsx';
import { useLatest } from './use-latest.ts';
import { useScrollArea } from './use-scroll-area.ts';

function drawMarquee(element: HTMLElement | null, area: Box | null): void {
  if (!element) return;
  element.hidden = !area;
  if (!area) return;
  element.style.top = `${area.top}px`;
  element.style.left = `${area.left}px`;
  element.style.width = `${area.right - area.left}px`;
  element.style.height = `${area.bottom - area.top}px`;
}

/** Selecting blocks with the keyboard, the mouse and the handle. */
function useSelectionEvents(
  editor: LexicalEditor,
  enabled: boolean,
  { listen }: Pick<ReturnType<typeof useBlockSelectionLayer>, 'listen'>
) {
  const marquee = useRef<HTMLDivElement>(null);
  const bind = useCallback(
    (container: HTMLElement) => {
      if (!enabled) return undefined;
      const events = new AbortController();
      const cleanups = [listen(), registerBlockSelection(editor)];
      watchBlockFocus(editor, container, events.signal);
      bindBlockMarquee(
        editor,
        container,
        (area) => drawMarquee(marquee.current, area),
        events.signal
      );
      return () => {
        events.abort();
        for (const cleanup of cleanups) cleanup();
      };
    },
    [editor, enabled, listen]
  );
  return {
    bind,
    element: (
      <div
        ref={marquee}
        hidden
        aria-hidden
        className="pointer-events-none absolute z-30 rounded-sm border border-accent bg-accent/10"
      />
    ),
  };
}

/** An image that is dragged ends up selected, with its toolbar, as after a click. */
function selectDragged(
  editor: LexicalEditor,
  keys: NodeKey[],
  selection: boolean
) {
  if (keys.length === 1 && selectImage(editor, keys[0])) return;
  if (selection) selectBlocks(editor, keys);
}

/** The handle with its menu, whole selected blocks, and dragging. */
function useBlockTools(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>,
  { handle, selection }: { handle: boolean; selection: boolean }
) {
  const handleRef = useRef<HTMLButtonElement>(null);
  const isFrozen = () => drag.isSettling();
  const layer = useBlockSelectionLayer(editor, containerRef, isFrozen);
  const events = useSelectionEvents(editor, selection, layer);
  const { openImage, imageDialog } = useImageInsertion(editor);
  const menu = useBlockMenuHost(editor, openImage, handleRef);
  /** The handle acts on all selected blocks when it belongs to one of them. */
  const keysOf = (key: NodeKey): NodeKey[] => {
    const selected = getBlockSelection(editor);
    return selected.includes(key) ? selected : [key];
  };
  const drag = useBlockDrag(editor, containerRef, {
    keysOf,
    onStart: (keys) => selectDragged(editor, keys, selection),
    onEnd: () => focusDocument(editor),
    onSettled: () => {
      hover.refresh();
      layer.refresh();
    },
  });
  const hover = useBlockHover({
    editor,
    containerRef,
    enabled: handle,
    isBlocked: () => menu.isOpen || drag.isActive() || drag.isSettling(),
    isFrozen,
  });
  const bindGutter = useGutterEvents(editor, containerRef, handle, {
    hover,
    openMenu: (keys) => menu.open({ keys }),
    onPressImage: (event, key) => drag.press(event, key),
  });
  const openMenu = (key: NodeKey) => {
    const keys = keysOf(key);
    if (selection) selectBlocks(editor, keys);
    menu.open({ keys });
  };
  const { bind: bindSelection } = events;
  const block = hover.hover;
  return {
    bind: useCallback(
      (element: HTMLDivElement) => {
        const cleanups = [bindGutter(element), bindSelection(element)];
        return () => {
          for (const cleanup of cleanups) cleanup?.();
        };
      },
      [bindGutter, bindSelection]
    ),
    onScroll: hover.refresh,
    element: (
      <>
        {handle ? imageDialog : null}
        {selection ? layer.element : null}
        {selection ? events.element : null}
        {handle && block ? (
          <BlockGutter
            hover={block}
            button={handleRef}
            isOpen={menu.isOpen}
            onOpen={(press) => drag.wasDrag(press) || openMenu(block.key)}
            onMove={(direction) =>
              moveBlocks(editor, keysOf(block.key), direction)
            }
            onLeave={() => focusDocument(editor)}
            isDragging={drag.isDragging}
            onPointerDown={(event) => drag.press(event, block.key)}
          />
        ) : null}
        {menu.element}
        {drag.element}
      </>
    ),
  };
}

/** Block controls over the scroll area. Render them inside it. */
export function BlockTools({
  editor,
  handle,
  selection,
}: {
  editor: LexicalEditor;
  handle: boolean;
  selection: boolean;
}) {
  const area = useRef<HTMLDivElement>(null);
  const { bind, onScroll, element } = useBlockTools(editor, area, {
    handle,
    selection,
  });
  const scroll = useLatest(onScroll);
  const attach = useCallback(
    (container: HTMLDivElement) => {
      area.current = container;
      const unbind = bind(container);
      const refresh = () => scroll.current();
      container.addEventListener('scroll', refresh, { passive: true });
      return () => {
        container.removeEventListener('scroll', refresh);
        unbind();
        area.current = null;
      };
    },
    [bind, scroll]
  );
  return (
    <>
      <span ref={useScrollArea(attach)} hidden />
      {element}
    </>
  );
}
