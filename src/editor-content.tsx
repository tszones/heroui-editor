import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { type ReactNode, useCallback, useRef } from 'react';
import { useBlockTools } from './block-tools.tsx';
import { EditorAccess } from './editor-access.tsx';
import { PastedImageUploads } from './image-uploads.tsx';
import { useTableTools } from './table-tools.tsx';

/** The scrolling document area and the block controls that float over it. */
export function EditorContent({
  blockHandle,
  blockSelection,
  tableHoverActions,
  children,
}: {
  blockHandle: boolean;
  blockSelection: boolean;
  tableHoverActions: boolean;
  children: ReactNode;
}) {
  const [editor] = useLexicalComposerContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const blocks = useBlockTools(editor, containerRef, {
    handle: blockHandle,
    selection: blockSelection,
  });
  const table = useTableTools(editor, containerRef, tableHoverActions);
  const bindContainer = useCallback(
    (element: HTMLDivElement | null) => {
      containerRef.current = element;
      if (!element) return;
      const cleanups = [blocks.bind(element), table.bind(element)];
      return () => {
        for (const cleanup of cleanups) cleanup?.();
        containerRef.current = null;
      };
    },
    [blocks.bind, table.bind]
  );
  return (
    <div
      ref={bindContainer}
      data-editor-scroll
      className="relative min-h-0 flex-1 overflow-y-auto outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [scrollbar-width:thin] data-block-dragging:cursor-grabbing data-block-dragging:**:cursor-grabbing!"
      onScroll={blocks.onScroll}
    >
      {children}
      <EditorAccess />
      <PastedImageUploads />
      {blocks.element}
      {table.element}
    </div>
  );
}
