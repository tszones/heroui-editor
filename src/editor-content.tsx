import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { type ReactNode, useCallback, useRef } from 'react';
import { useBlockTools } from './block-tools.tsx';
import { PastedImageUploads } from './image-uploads.tsx';
import { useTableHover } from './table-hover.tsx';
import { TableHoverActionsWithConfirm } from './table-hover-confirm.tsx';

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
  const table = useTableHover(editor, tableHoverActions, blockSelection);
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
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to focus the scroll region to reach long documents.
      tabIndex={0}
      className="relative min-h-0 flex-1 overflow-y-auto outline-none [scrollbar-width:thin] data-block-dragging:cursor-grabbing data-block-dragging:**:cursor-grabbing!"
      onScroll={blocks.onScroll}
    >
      {children}
      <PastedImageUploads />
      <TableHoverActionsWithConfirm editor={editor} selection={table.active} />
      {blocks.element}
    </div>
  );
}
