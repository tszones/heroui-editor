import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { ReactNode } from 'react';
import { TableHeaderOnDemand } from './document-parts-on-demand.tsx';
import { EditorAccess } from './editor-access.tsx';
import { watchEditorView } from './editor-view.ts';
import { ImageUploads } from './image-uploads.tsx';
import { BlockTools, TableTools } from './writing-on-demand.tsx';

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
  return (
    <div
      ref={watchEditorView}
      data-editor-scroll
      className="relative min-h-0 flex-1 overflow-y-auto outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [scrollbar-width:thin] data-block-dragging:cursor-grabbing data-block-dragging:**:cursor-grabbing!"
    >
      {children}
      <EditorAccess />
      <ImageUploads />
      <TableTools editor={editor} controls={tableHoverActions} />
      <TableHeaderOnDemand editor={editor} />
      {blockHandle || blockSelection ? (
        <BlockTools
          editor={editor}
          handle={blockHandle}
          selection={blockSelection}
        />
      ) : null}
    </div>
  );
}
