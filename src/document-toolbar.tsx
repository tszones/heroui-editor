import type { BaseSelection, LexicalEditor } from 'lexical';
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useToolbarLayout } from './editor-toolbar.tsx';
import { openFind } from './find-command.ts';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { openLink } from './link-command.ts';
import { LinkEditor } from './link-editor.tsx';
import { useLinkField } from './link-field.ts';
import { captureSelection } from './link-url.ts';
import { useToolbarKeys } from './toolbar-keys.ts';
import { useToolbarWheel } from './toolbar-scroll.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useEditorSelector } from './use-editor-selector.ts';

export interface DocumentToolbarState {
  editor: LexicalEditor;
  isLinkOpen: boolean;
  /** Opens or closes the link field beside the toolbar. */
  toggleLink: () => void;
  /** Opens the image dialog. Missing when the host inserts images itself. */
  openImage?: () => void;
  /** Opens find and replace. */
  openFind: () => void;
}

const DocumentToolbarContext = createContext<DocumentToolbarState | null>(null);

/** Actions that need a field or dialog, for controls in a `DocumentToolbar`. */
export function useDocumentToolbar(): DocumentToolbarState {
  const state = useContext(DocumentToolbarContext);
  if (!state)
    throw new Error('useDocumentToolbar must run inside DocumentToolbar.');
  return state;
}

export interface DocumentToolbarProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'role'> {
  /** Around the toolbar and the fields that open beside it. */
  frameClassName?: string;
  children: ReactNode;
}

/**
 * The fixed toolbar without a look. It brings arrow keys, sideways scrolling,
 * the link field and the image dialog. Put any rows and controls inside and
 * style them with `className`. Outside `Editor`, render `EditorFindPanel` as well.
 */
export function DocumentToolbar({
  frameClassName,
  className,
  children,
  ...props
}: DocumentToolbarProps) {
  const editor = useEditorComposer();
  const { position } = useToolbarLayout();
  const { commands } = useEditorMessages();
  const builtInImage = useBuiltInImage();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const linkUrl = useEditorSelector((state) => state.selection.linkUrl);
  const [isLinkOpen, setLinkOpen] = useState(false);
  const linkSelection = useRef<BaseSelection | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useToolbarWheel(scroller);
  const frame = useLinkField(editor, linkSelection, setLinkOpen);
  const keys = useToolbarKeys(editor, scroller);
  const toggleLink = useCallback(() => {
    if (!isLinkOpen && openLink(editor)) return;
    if (!isLinkOpen) linkSelection.current = captureSelection(editor);
    setLinkOpen(!isLinkOpen);
  }, [editor, isLinkOpen]);
  const state = useMemo<DocumentToolbarState>(
    () => ({
      editor,
      isLinkOpen,
      toggleLink,
      openImage: builtInImage ? () => openImage() : undefined,
      openFind: () => openFind(editor),
    }),
    [editor, isLinkOpen, toggleLink, builtInImage, openImage]
  );
  const fields = (
    <>
      {builtInImage ? imageDialog : null}
      {isLinkOpen ? (
        <LinkEditor
          editor={editor}
          url={linkUrl}
          selection={linkSelection.current}
          edge={position}
          onClose={() => setLinkOpen(false)}
        />
      ) : null}
    </>
  );
  return (
    <DocumentToolbarContext.Provider value={state}>
      <div
        ref={frame}
        data-editor-toolbar=""
        data-toolbar-position={position}
        className={cn('w-full min-w-0 shrink-0', frameClassName)}
      >
        {position === 'bottom' ? fields : null}
        <div
          aria-label={commands.formatting}
          {...props}
          role="toolbar"
          {...keys}
          className={className}
        >
          {children}
        </div>
        {position === 'top' ? fields : null}
      </div>
    </DocumentToolbarContext.Provider>
  );
}
