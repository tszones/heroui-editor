import type { LexicalEditor } from 'lexical';
import { type RefObject, useRef, useState } from 'react';
import { useBlockHit } from './block-hover.ts';
import { type DropEdge, moveBlock } from './block-move.ts';

interface DropTarget {
  key: string;
  edge: DropEdge;
  top: number;
}

function useDropTarget(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>
) {
  const hitAt = useBlockHit(editor);
  return (event: DragEvent, source: string): DropTarget | null => {
    const key = hitAt(event.target, event)?.key;
    const block = key && editor.getElementByKey(key);
    const container = containerRef.current;
    if (!block || !container || key === source) return null;
    const rect = block.getBoundingClientRect();
    const before = event.clientY < rect.top + rect.height / 2;
    const frame = container.getBoundingClientRect();
    return {
      key,
      edge: before ? 'before' : 'after',
      top: (before ? rect.top : rect.bottom) - frame.top + container.scrollTop,
    };
  };
}

export function useBlockDrag(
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
    element: <DropLine target={dropTarget} />,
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
