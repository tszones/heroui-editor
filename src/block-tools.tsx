import type { LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useCallback, useRef } from 'react';
import type { Box } from './block-boxes.ts';
import { useBlockDrag } from './block-drag.tsx';
import { moveBlocksBy } from './block-edit.ts';
import { useGutterEvents } from './block-events.ts';
import { watchBlockFocus } from './block-focus.ts';
import { BlockGutter } from './block-gutter.tsx';
import { useBlockHover } from './block-hover.ts';
import { bindBlockMarquee } from './block-marquee.ts';
import { useBlockMenuHost } from './block-menu-host.tsx';
import { readBlockSelection, selectBlocks } from './block-selection.ts';
import { registerBlockSelection } from './block-selection-keys.ts';
import { useBlockSelectionLayer } from './block-selection-layer.tsx';
import { useImageInsertion } from './image-insert.tsx';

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

/** The handle with its menu, whole selected blocks, and dragging. */
export function useBlockTools(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>,
  { handle, selection }: { handle: boolean; selection: boolean }
) {
  const handleRef = useRef<HTMLButtonElement>(null);
  const layer = useBlockSelectionLayer(editor, containerRef);
  const events = useSelectionEvents(editor, selection, layer);
  const { openImage, imageDialog } = useImageInsertion(editor);
  const menu = useBlockMenuHost(editor, openImage, handleRef);
  const drag = useBlockDrag(editor, containerRef);
  const hover = useBlockHover({
    editor,
    containerRef,
    enabled: handle,
    isBlocked: () => menu.isOpen || drag.isDragging(),
  });
  const bindGutter = useGutterEvents(editor, containerRef, handle, {
    hover,
    drag,
    openMenu: (keys) => menu.open({ keys }),
  });
  /** The handle acts on all selected blocks when it belongs to one of them. */
  const keysOf = (key: NodeKey): NodeKey[] => {
    const selected = readBlockSelection(editor);
    return selected.includes(key) ? selected : [key];
  };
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
            onOpen={() => openMenu(block.key)}
            onMove={(direction) =>
              moveBlocksBy(editor, keysOf(block.key), direction)
            }
            onDragStart={drag.start}
            onDragEnd={drag.reset}
          />
        ) : null}
        {menu.element}
        {drag.element}
      </>
    ),
  };
}
