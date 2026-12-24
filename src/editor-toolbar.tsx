import type { BaseSelection } from 'lexical';
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from './cn.ts';
import type { ToolbarPosition, ToolbarVariant } from './editor-config.ts';
import { useFirstMessages } from './first-messages.tsx';
import { FullscreenButton, useFullscreen } from './fullscreen.tsx';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { useLinkField } from './link-field.ts';
import { warmPanels } from './panels-on-demand.tsx';
import { ToolbarOverlays } from './toolbar-groups.tsx';
import { ToolbarRail } from './toolbar-rail.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useSelectionState } from './use-selection-state.ts';

type ToolbarLayout = {
  variant: ToolbarVariant;
  position: ToolbarPosition;
};

const ToolbarLayoutContext = createContext<ToolbarLayout>({
  variant: 'full',
  position: 'top',
});

/** Layout for an `EditorToolbar` rendered inside `Editor`. */
export function ToolbarLayoutProvider({
  variant,
  position,
  children,
}: ToolbarLayout & { children: ReactNode }) {
  const value = useMemo(() => ({ variant, position }), [variant, position]);
  return (
    <ToolbarLayoutContext.Provider value={value}>
      {children}
    </ToolbarLayoutContext.Provider>
  );
}

export function useToolbarLayout(
  override?: Partial<ToolbarLayout>
): ToolbarLayout {
  const layout = useContext(ToolbarLayoutContext);
  return {
    variant: override?.variant ?? layout.variant,
    position: override?.position ?? layout.position,
  };
}

/** Stays on screen while the other controls scroll sideways. */
function PinnedFullscreen() {
  if (!useFullscreen()) return null;
  return (
    <div className="flex shrink-0 self-start border-s border-separator px-1.5 py-1.5">
      <FullscreenButton />
    </div>
  );
}

/**
 * The default formatting toolbar. Every control reads from the Lexical
 * selection, so it stays correct for keyboard-driven changes too.
 * Optional `variant` and `position` override the layout `Editor` provides.
 */
export function EditorToolbar({
  variant: variantProp,
  position: positionProp,
}: {
  variant?: ToolbarVariant;
  position?: ToolbarPosition;
} = {}) {
  const { variant, position } = useToolbarLayout({
    variant: variantProp,
    position: positionProp,
  });
  const editor = useEditorComposer();
  const { selection, canUndo, canRedo } = useSelectionState();
  const builtInImage = useBuiltInImage();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const [linkOpen, setLinkOpen] = useState(false);
  const linkSelection = useRef<BaseSelection | null>(null);
  const frame = useLinkField(editor, linkSelection, setLinkOpen);
  const { commands } = useFirstMessages();
  const linkEdge = position === 'bottom' ? 'bottom' : 'top';
  const overlays = (
    <ToolbarOverlays
      editor={editor}
      builtInImage={builtInImage}
      imageDialog={imageDialog}
      linkOpen={linkOpen}
      linkSelection={linkSelection}
      linkUrl={selection.linkUrl}
      setLinkOpen={setLinkOpen}
      linkEdge={linkEdge}
    />
  );

  return (
    <div
      ref={frame}
      data-editor-toolbar=""
      onPointerEnter={warmPanels}
      onFocusCapture={warmPanels}
      data-toolbar-variant={variant}
      data-toolbar-position={position}
      className={cn(
        'w-full min-w-0 shrink-0 border-separator',
        position === 'bottom' ? 'border-t' : 'border-b',
        variant === 'compact' ? 'bg-transparent' : 'bg-surface-secondary/35'
      )}
    >
      {position === 'bottom' ? overlays : null}
      <div className="flex items-center">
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
          variant={variant}
        />
        <PinnedFullscreen />
      </div>
      {position === 'top' ? overlays : null}
    </div>
  );
}
