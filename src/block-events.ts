import type { LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useCallback } from 'react';
import type { useBlockHover } from './block-hover.ts';
import { registerBlockKeys } from './block-keys.ts';
import { readPicture } from './image-picture.ts';
import { isAltShift } from './key-letter.ts';
import { useLatest } from './use-latest.ts';

type HoverEvents = ReturnType<typeof useBlockHover>;
interface BlockEvents {
  hover: HoverEvents;
  openMenu: (keys: NodeKey[]) => void;
  /** An image is its own handle, for a mouse. */
  onPressImage: (event: PointerEvent, key: NodeKey) => void;
}

function bindFocusEvents(
  element: HTMLElement,
  events: RefObject<BlockEvents>,
  signal: AbortSignal
) {
  // The first click focuses the document before it moves the caret there.
  const followCaret = () =>
    setTimeout(() => {
      if (!signal.aborted) events.current.hover.onFocus();
    }, 0);
  // Somebody may be writing already when the block controls arrive. A block
  // under the pointer keeps the handle.
  if (element.contains(element.ownerDocument.activeElement))
    setTimeout(() => {
      const { hover } = events.current;
      if (!signal.aborted && !hover.hover) hover.onFocus();
    }, 0);
  element.addEventListener(
    'focusin',
    (event) => {
      if ((event.target as HTMLElement).closest('[data-block-gutter]')) return;
      followCaret();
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
      if (isAltShift(event, 'b')) {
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
  editor: LexicalEditor,
  element: HTMLElement,
  events: RefObject<BlockEvents>,
  signal: AbortSignal
) {
  const activate = (event: PointerEvent) =>
    events.current.hover.onPointerMove(event);
  element.addEventListener(
    'pointermove',
    (event) => {
      // A finger points by tapping. A handle that followed a swipe would open.
      if (event.pointerType !== 'touch') activate(event);
    },
    { signal }
  );
  element.addEventListener(
    'pointerdown',
    (event) => {
      activate(event);
      const image =
        event.pointerType !== 'touch' && readPicture(editor, event.target);
      if (image) events.current.onPressImage(event, image);
    },
    { signal }
  );
  element.addEventListener(
    'pointerleave',
    (event) => {
      // A finger leaves with every tap. Its block keeps the handle.
      if (event.pointerType === 'mouse') events.current.hover.onPointerLeave();
    },
    { signal }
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
      bindPointerEvents(editor, element, events, controller.signal);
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
