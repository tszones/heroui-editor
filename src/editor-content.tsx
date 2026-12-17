import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor } from 'lexical';
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useRef,
  useState,
} from 'react';
import { useGutterEvents } from './block-events.ts';
import { BlockGutter } from './block-gutter.tsx';
import {
  blockElementAt,
  useBlockHover,
  useBlockKeys,
  useMeasure,
} from './block-hover.ts';
import { type DropEdge, moveBlock } from './block-move.ts';
import { useImageInsertion } from './image-insert.tsx';
import { useTableHover } from './table-hover.tsx';
import { TableHoverActionsWithConfirm } from './table-hover-confirm.tsx';

interface DropTarget {
  key: string;
  edge: DropEdge;
  top: number;
}
function useDropTarget(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>
) {
  const keyOf = useBlockKeys(editor);
  const measure = useMeasure(containerRef, editor);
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

function DropLine({ target }: { target: DropTarget | null }) {
  if (!target) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-4 z-20 h-0.5 rounded-[calc(var(--radius)*4)] bg-accent"
      style={{ top: target.top }}
    />
  );
}

/** The scrolling document area and the gutter controls that float over it. */
export function EditorContent({
  blockHandle,
  tableHoverActions,
  children,
}: {
  blockHandle: boolean;
  tableHoverActions: boolean;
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
  const bindGutter = useGutterEvents(
    editor,
    containerRef,
    blockHandle,
    hover,
    drag
  );
  const table = useTableHover(editor, tableHoverActions);
  const bindContainer = useCallback(
    (element: HTMLDivElement | null) => {
      containerRef.current = element;
      if (!element) return;
      const cleanups = [bindGutter(element), table.bind(element)].filter(
        (cleanup): cleanup is () => void => typeof cleanup === 'function'
      );
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    },
    [bindGutter, table.bind]
  );
  return (
    <div
      ref={bindContainer}
      data-editor-scroll
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to focus the scroll region to reach long documents.
      tabIndex={0}
      className="relative min-h-0 flex-1 overflow-y-auto outline-none [scrollbar-width:thin]"
      onScroll={hover.refresh}
    >
      {children}
      {blockHandle ? imageDialog : null}
      <TableHoverActionsWithConfirm editor={editor} selection={table.active} />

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
