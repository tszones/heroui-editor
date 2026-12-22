import type { LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useCallback } from 'react';
import type { useBlockHover } from './block-hover.ts';
import { registerBlockKeys } from './block-keys.ts';
import { useLatest } from './use-latest.ts';

type HoverEvents = ReturnType<typeof useBlockHover>;
interface DragEvents {
  onDragOver: (event: DragEvent) => void;
  onDrop: (event: DragEvent) => void;
}
interface BlockEvents {
  hover: HoverEvents;
  drag: DragEvents;
  openMenu: (keys: NodeKey[]) => void;
}

function bindFocusEvents(
  element: HTMLElement,
  events: RefObject<BlockEvents>,
  signal: AbortSignal
) {
  element.addEventListener(
    'focusin',
    (event) => {
      if ((event.target as HTMLElement).closest('[data-block-gutter]')) return;
      // The first click focuses the document before it moves the caret there.
      setTimeout(() => {
        if (!signal.aborted) events.current.hover.onFocus();
      }, 0);
    },
    { signal }
  );
  element.addEventListener(
    'keyup',
    () => {
      const anchor = element.ownerDocument.getSelection()?.anchorNode;
      const active = element.ownerDocument.activeElement as HTMLElement | null;
      if (active?.closest('[data-block-gutter]')) return;
      // Whole selected blocks have no caret.
      if (anchor ? element.contains(anchor) : element.contains(active))
        events.current.hover.onFocus();
    },
    { signal }
  );
  element.addEventListener(
    'keydown',
    (event) => {
      if (event.altKey && event.shiftKey && event.code === 'KeyB') {
        event.preventDefault();
        element
          .querySelector<HTMLButtonElement>('[data-block-gutter] button')
          ?.focus();
      }
    },
    { signal }
  );
}

function bindPointerEvents(
  element: HTMLElement,
  events: RefObject<BlockEvents>,
  signal: AbortSignal
) {
  const activate = (event: PointerEvent) =>
    events.current.hover.onPointerMove(event);
  element.addEventListener('pointermove', activate, { signal });
  element.addEventListener('pointerdown', activate, { signal });
  element.addEventListener(
    'pointerleave',
    (event) => {
      // A finger leaves with every tap. Its block keeps the handle.
      if (event.pointerType === 'mouse') events.current.hover.onPointerLeave();
    },
    { signal }
  );
  // Capture native events so decorator portals and table cells share one path.
  const over = (event: DragEvent) => events.current.drag.onDragOver(event);
  element.addEventListener('dragenter', over, { capture: true, signal });
  element.addEventListener('dragover', over, { capture: true, signal });
  element.addEventListener(
    'drop',
    (event) => events.current.drag.onDrop(event),
    { capture: true, signal }
  );
}

/** Native DOM listeners also cover Lexical decorator content rendered in portals. */
export function useGutterEvents(
  editor: LexicalEditor,
  container: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  handlers: BlockEvents
) {
  const events = useLatest(handlers);
  return useCallback(
    (element: HTMLDivElement | null) => {
      container.current = element;
      if (!element || !enabled) return;
      const controller = new AbortController();
      bindFocusEvents(element, events, controller.signal);
      bindPointerEvents(element, events, controller.signal);
      const resize = new ResizeObserver(() => events.current.hover.refresh());
      resize.observe(element);
      const unbindKeys = registerBlockKeys(editor, (keys) => {
        events.current.hover.onFocus();
        events.current.openMenu(keys);
      });
      let frame = 0;
      const unbind = editor.registerUpdateListener(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => events.current.hover.refresh());
      });
      return () => {
        controller.abort();
        resize.disconnect();
        unbind();
        unbindKeys();
        cancelAnimationFrame(frame);
        container.current = null;
      };
    },
    [editor, container, enabled, events]
  );
}
