import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { BaseSelection } from 'lexical';
import { useRef, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { ToolbarOverlays } from './toolbar-groups.tsx';
import { ToolbarRail } from './toolbar-rail.tsx';
import { useSelectionState } from './use-selection-state.ts';

/**
 * The default formatting toolbar. Every control reads from the Lexical
 * selection, so it stays correct for keyboard-driven changes too.
 */
export function EditorToolbar() {
  const [editor] = useLexicalComposerContext();
  const { selection, canUndo, canRedo } = useSelectionState();
  const builtInImage = useBuiltInImage();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const [linkOpen, setLinkOpen] = useState(false);
  const linkSelection = useRef<BaseSelection | null>(null);
  const { commands } = useEditorMessages();

  return (
    <div
      data-editor-toolbar=""
      className="w-full min-w-0 shrink-0 border-b border-separator bg-surface-secondary/35"
    >
      <ToolbarRail
        editor={editor}
        selection={selection}
        commands={commands}
        canUndo={canUndo}
        canRedo={canRedo}
        builtInImage={builtInImage}
        linkOpen={linkOpen}
        linkSelection={linkSelection}
        setLinkOpen={setLinkOpen}
        openImage={openImage}
      />
      <ToolbarOverlays
        editor={editor}
        builtInImage={builtInImage}
        imageDialog={imageDialog}
        linkOpen={linkOpen}
        linkSelection={linkSelection}
        linkUrl={selection.linkUrl}
        setLinkOpen={setLinkOpen}
      />
    </div>
  );
}
