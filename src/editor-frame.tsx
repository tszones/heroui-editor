import { useLocale } from '@heroui/react';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { type ReactNode, useMemo } from 'react';
import { TableCaptions } from './block-caption.tsx';
import { imageBleed } from './block-classes.ts';
import { useBlockContextMenu } from './block-context-menu.tsx';
import { BlockParts } from './block-parts.tsx';
import { HostWrapContext } from './block-style-context.tsx';
import { BlockStyleLayer } from './block-style-layer.tsx';
import { CalloutHeads } from './callout-controls.tsx';
import { ChecklistCheckboxLayer } from './checklist-checkboxes.tsx';
import { cn } from './cn.ts';
import { CodeBlockControls } from './code-controls.tsx';
import { CodeBlockPreviews } from './code-previews.tsx';
import { characterLimit } from './document-stats.ts';
import { EditorChromePlate, EditorToolbarSlot } from './editor-chrome.tsx';
import {
  type EditorCanvas,
  resolveEditorCanvas,
  resolveEditorVariants,
} from './editor-config.ts';
import { EditorContent } from './editor-content.tsx';
import {
  canvasToneClass,
  frameClass,
  toolbarVariantOf,
} from './editor-frame-look.ts';
import type { EditorFrameProps } from './editor-frame-props.ts';
import { EditorDocumentLanguage } from './editor-language.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { EditorPanelLayout } from './editor-panel.tsx';
import { EditorStatusBar } from './editor-status-bar.tsx';
import { CompactSurfaceProvider } from './editor-surface.tsx';
import { EditorVariantsProvider } from './editor-variants.tsx';
import { EditorFindPanel, FindPanelContext } from './find-replace.tsx';
import { FullscreenLayer, FullscreenProvider } from './fullscreen.tsx';
import { HeadingLevelsProvider } from './heading-levels-provider.tsx';
import { HeadingLinks } from './heading-links.tsx';
import { EditorOverlayScope } from './overlay-scope.tsx';
import { WritingMenus } from './writing-menus.tsx';
import {
  useEditableAfterHydration,
  useWritingSurface,
} from './writing-surface.ts';

function DocumentSurface(props: EditorFrameProps) {
  const { blockHandle, tableHoverActions, readOnly } = props;
  const { blockSelection = blockHandle } = props;
  const { textPatterns, maxLength } = props;
  const bind = useWritingSurface(
    Boolean(textPatterns),
    characterLimit(maxLength)
  );
  const editable = useEditableAfterHydration();
  const context = useBlockContextMenu();
  const { table } = useEditorMessages();
  const showMenu = props.contextMenu && !readOnly;
  return (
    <EditorContent
      blockHandle={blockHandle && !readOnly}
      blockSelection={blockSelection && !readOnly}
      tableHoverActions={Boolean(tableHoverActions) && !readOnly}
    >
      <div
        ref={bind}
        className="relative mx-auto grid min-h-full w-full max-w-[var(--editor-column,100%)] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(max-content,auto)]"
      >
        <EditorDocumentLanguage />
        <ContentEditable
          {...editable}
          onContextMenu={showMenu ? context.onContextMenu : undefined}
          aria-label={props.ariaLabel}
          data-table-label={table.label}
          className={cn(
            // Fills the frame, so a click below the text works. Lexical warns about flex.
            'ps-8 pe-4 text-base leading-7 outline-none sm:pe-5',
            props.toolbar === 'compact' ? 'py-2' : 'py-4',
            imageBleed,
            props.contentClassName
          )}
        />
        {props.placeholder}
        <ChecklistCheckboxLayer />
        <CodeBlockControls />
        <CodeBlockPreviews />
        <HeadingLinks links={props.headingLinks} />
        <TableCaptions />
        <CalloutHeads />
        <BlockParts />
        <BlockStyleLayer />
      </div>
      {readOnly ? null : (
        <>
          {showMenu && context.menu}
          <WritingMenus {...props} />
        </>
      )}
    </EditorContent>
  );
}

function CanvasRegion({
  canvas,
  ...props
}: EditorFrameProps & { canvas: EditorCanvas }) {
  return (
    <div
      data-editor-canvas={canvas}
      className={cn(
        'flex min-h-0 min-w-0 flex-1 flex-col',
        canvasToneClass[canvas]
      )}
    >
      {props.loadError ? (
        <p className="px-5 py-6 text-sm text-danger" role="alert">
          {props.loadError}
        </p>
      ) : (
        <HostWrapContext.Provider value={props.codeBlockWrap ?? true}>
          <DocumentSurface {...props} />
        </HostWrapContext.Provider>
      )}
    </div>
  );
}

export function EditorFrame(props: EditorFrameProps) {
  const frame = <Frame {...props} />;
  if (!props.fullscreen) return frame;
  return <FullscreenProvider>{frame}</FullscreenProvider>;
}

function Frame(props: EditorFrameProps) {
  const { toolbar, readOnly, loadError, statusBar, maxLength } = props;
  const position = props.toolbarPosition ?? 'top';
  const limit = characterLimit(maxLength);
  const codeBlockWrap = props.codeBlockWrap ?? true;
  const { locale, direction } = useLocale();
  const compact = toolbar === 'compact';
  const canvas = resolveEditorCanvas(props.canvas);
  const variants = useMemo(
    () => resolveEditorVariants(props.variants),
    [
      props.variants?.table,
      props.variants?.selectionToolbar,
      props.variants?.heading,
      props.variants?.slashMenu,
    ]
  );
  const showToolbar = !loadError && !readOnly && Boolean(toolbar);
  const toolbarNode = showToolbar ? (
    <EditorToolbarSlot toolbar={toolbar} position={position} />
  ) : null;
  const findPanel = props.findPanel ?? true;
  const frame = (rows: ReactNode) => (
    <div
      lang={locale}
      dir={direction}
      className={frameClass(compact, codeBlockWrap, props.className)}
      data-editor-frame=""
      data-editor-variant-table={variants.table}
      data-editor-variant-heading={variants.heading}
      data-editor-variant-floating-toolbar={variants.selectionToolbar}
      data-editor-variant-slash-menu={variants.slashMenu}
      data-toolbar-position={position}
      data-toolbar-variant={toolbarVariantOf(toolbar, showToolbar)}
      data-code-block-wrap={codeBlockWrap ? 'true' : 'false'}
      data-readonly={readOnly || loadError ? 'true' : undefined}
    >
      {!loadError && !showToolbar ? (
        <EditorChromePlate>
          <EditorFindPanel />
        </EditorChromePlate>
      ) : null}
      {position === 'top' ? toolbarNode : null}
      {rows}
      {position === 'bottom' ? toolbarNode : null}
      {(statusBar || limit !== undefined) && !loadError ? (
        <EditorChromePlate>
          <EditorStatusBar maxLength={limit} />
        </EditorChromePlate>
      ) : null}
      {typeof findPanel === 'boolean' || loadError ? null : findPanel}
      {props.children ? (
        <EditorChromePlate>{props.children}</EditorChromePlate>
      ) : null}
      <FullscreenLayer />
    </div>
  );
  return (
    <EditorVariantsProvider value={variants}>
      <CompactSurfaceProvider compact={compact}>
        <HeadingLevelsProvider levels={props.headingLevels}>
          <FindPanelContext.Provider value={findPanel}>
            <EditorOverlayScope
              comments={props.comments}
              commentAuthor={props.commentAuthor}
            >
              <EditorPanelLayout render={frame}>
                <CanvasRegion {...props} canvas={canvas} />
              </EditorPanelLayout>
            </EditorOverlayScope>
          </FindPanelContext.Provider>
        </HeadingLevelsProvider>
      </CompactSurfaceProvider>
    </EditorVariantsProvider>
  );
}
