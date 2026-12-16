import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNearestNodeFromDOMNode, type LexicalEditor } from 'lexical';
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useRef,
  useState,
} from 'react';

import { BlockGutter, type HoveredBlock } from './block-gutter.tsx';
import { type DropEdge, moveBlock } from './block-move.ts';
import { useImageInsertion } from './image-insert.tsx';
import { useLatest } from './use-latest.ts';

interface DropTarget {
  key: string;
  edge: DropEdge;
  top: number;
}

/** Direct child of the editable root that contains `target`. */
function blockElementAt(
  target: EventTarget | null,
  root: HTMLElement | null
): HTMLElement | null {
  if (!root || !(target instanceof HTMLElement)) return null;

  let element: HTMLElement | null = target;
  while (element && element.parentElement !== root) {
    if (element === root) return null;
    element = element.parentElement;
  }
  return element;
}

/** Lexical key for a block element, cached per DOM node. */
function useBlockKeys(editor: LexicalEditor) {
  const cache = useRef(new WeakMap<HTMLElement, string>());

  return (element: HTMLElement): string => {
    const cached = cache.current.get(element);
    if (cached) return cached;

    // `$getNearestNodeFromDOMNode` needs the editor in context; without the
    // option Lexical only sets the active state, not the active editor.
    const key =
      editor
        .getEditorState()
        .read(() => $getNearestNodeFromDOMNode(element)?.getKey(), {
          editor,
        }) ?? '';
    if (key) cache.current.set(element, key);
    return key;
  };
}

function useMeasure(containerRef: RefObject<HTMLDivElement | null>) {
  return (element: HTMLElement) => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = element.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    return {
      top: rect.top - containerRect.top + container.scrollTop,
      height: rect.height,
    };
  };
}

function useBlockHover({
  editor,
  containerRef,
  enabled,
  isBlocked,
}: {
  editor: LexicalEditor;
  containerRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  isBlocked: () => boolean;
}) {
  const [hover, setHover] = useState<HoveredBlock | null>(null);
  const keyOf = useBlockKeys(editor);
  const measure = useMeasure(containerRef);

  const onPointerMove = (event: PointerEvent) => {
    if (!enabled || isBlocked()) return;

    const target = event.target as HTMLElement;
    if (target.closest('[data-block-gutter]')) return;

    const root = editor.getRootElement();
    // Menus and toolbars render in portals; ignore them so hovering a menu does
    // not drop the block the gutter belongs to.
    if (!root || !root.contains(target)) return;

    const block = blockElementAt(target, root);
    if (!block) return;

    const box = measure(block);
    const key = keyOf(block);
    if (!box || !key) return;

    setHover((current) =>
      current &&
      current.key === key &&
      current.top === box.top &&
      current.height === box.height
        ? current
        : { key, ...box }
    );
  };

  return {
    hover,
    onPointerMove,
    onPointerLeave: () => {
      if (!isBlocked()) setHover(null);
    },
  };
}

function useDropTarget(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>
) {
  const keyOf = useBlockKeys(editor);
  const measure = useMeasure(containerRef);
  return (event: DragEvent, source: string): DropTarget | null => {
    const block = blockElementAt(event.target, editor.getRootElement());
    if (!block) return null;
    const key = keyOf(block);
    const box = measure(block);
    if (!key || key === source || !box) return null;
    const rect = block.getBoundingClientRect();
    const before = event.clientY < rect.top + rect.height / 2;
    return {
      key,
      edge: before ? 'before' : 'after',
      top: before ? box.top : box.top + box.height,
    };
  };
}

function useBlockDrag(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>
) {
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const sourceRef = useRef<string | null>(null);
  const targetAt = useDropTarget(editor, containerRef);
  const reset = () => {
    sourceRef.current = null;
    setDropTarget(null);
  };
  return {
    dropTarget,
    onDragOver(event: DragEvent) {
      const source = sourceRef.current;
      if (!source) return;
      event.preventDefault();
      event.stopPropagation();
      setDropTarget(targetAt(event, source));
    },
    onDrop(event: DragEvent) {
      const source = sourceRef.current;
      if (!source) return;
      event.preventDefault();
      event.stopPropagation();
      // A fast drag can finish before the last dragover has rendered.
      const target = targetAt(event, source);
      if (target) moveBlock(editor, source, target.key, target.edge);
      reset();
    },
    reset,
    start: (key: string) => {
      sourceRef.current = key;
    },
    isDragging: () => sourceRef.current !== null,
  };
}

// Decorator content renders in React portals. Native events follow the DOM
// and reach the gutter even when the pointer is directly over an image.
function useGutterEvents(
  container: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  hover: ReturnType<typeof useBlockHover>,
  drag: ReturnType<typeof useBlockDrag>
) {
  const handlers = useLatest({ hover, drag });
  return useCallback(
    (element: HTMLDivElement | null) => {
      container.current = element;
      if (!element || !enabled) return;
      const controller = new AbortController();
      const { signal } = controller;
      element.addEventListener(
        'pointermove',
        (event) => handlers.current.hover.onPointerMove(event),
        { signal }
      );
      element.addEventListener(
        'pointerleave',
        () => handlers.current.hover.onPointerLeave(),
        { signal }
      );
      // A fast drag across table cells can enter a new element on every
      // pointer move without ever emitting dragover on the final cell.
      const over = (event: DragEvent) =>
        handlers.current.drag.onDragOver(event);
      element.addEventListener('dragenter', over, { capture: true, signal });
      element.addEventListener('dragover', over, { capture: true, signal });
      element.addEventListener(
        'drop',
        (event) => handlers.current.drag.onDrop(event),
        { capture: true, signal }
      );
      return () => {
        controller.abort();
        container.current = null;
      };
    },
    [container, enabled, handlers]
  );
}

function DropLine({ target }: { target: DropTarget | null }) {
  if (!target) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-4 z-20 h-0.5 rounded-full bg-accent"
      style={{ top: target.top }}
    />
  );
}

/** The scrolling document area and the gutter controls that float over it. */
export function EditorContent({
  blockHandle,
  children,
}: {
  blockHandle: boolean;
  children: ReactNode;
}) {
  const [editor] = useLexicalComposerContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { openImage, imageDialog } = useImageInsertion(editor);
  const drag = useBlockDrag(editor, containerRef);
  const hover = useBlockHover({
    editor,
    containerRef,
    enabled: blockHandle,
    isBlocked: () => menuOpen || drag.isDragging(),
  });

  const bindContainer = useGutterEvents(containerRef, blockHandle, hover, drag);
  return (
    <div
      ref={bindContainer}
      data-editor-scroll
      className="relative min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]"
      onScroll={hover.onPointerLeave}
    >
      {children}
      {blockHandle ? imageDialog : null}

      {blockHandle && hover.hover ? (
        <div
          data-block-gutter
          className="pointer-events-none absolute inset-x-0 z-20"
          style={{ top: hover.hover.top, height: hover.hover.height }}
        >
          <BlockGutter
            editor={editor}
            hover={hover.hover}
            onMenuOpenChange={setMenuOpen}
            onImage={openImage}
            onDragStart={drag.start}
            onDragEnd={drag.reset}
          />
        </div>
      ) : null}

      <DropLine target={drag.dropTarget} />
    </div>
  );
}
