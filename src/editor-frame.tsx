import { useLocale } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import {
  type ReactNode,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { useBlockContextMenu } from './block-context-menu.tsx';
import { ChecklistCheckboxLayer } from './checklist-checkboxes.tsx';
import { cn } from './cn.ts';
import { CodeBlockControls } from './code-controls.tsx';
import { CodeBlockPreviews } from './code-previews.tsx';
import { characterLimit } from './document-stats.ts';
import { EditorChromePlate, EditorToolbarSlot } from './editor-chrome.tsx';
import {
  type EditorCanvas,
  type EditorProps,
  resolveEditorCanvas,
  resolveEditorVariants,
} from './editor-config.ts';
import { EditorContent } from './editor-content.tsx';
import { EditorDirection } from './editor-direction.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { EditorStatusBar } from './editor-status-bar.tsx';
import { CompactSurfaceProvider } from './editor-surface.tsx';
import { EditorVariantsProvider } from './editor-variants.tsx';
import { FindReplace } from './find-replace.tsx';
import { watchWritingHighlights } from './writing-highlights.ts';
import { WritingMenus } from './writing-menus.tsx';

type EditorFrameProps = Pick<
  EditorProps,
  | 'canvas'
  | 'className'
  | 'contentClassName'
  | 'children'
  | 'contextMenu'
  | 'maxLength'
  | 'textPatterns'
  | 'mentions'
  | 'completions'
  | 'suggestionMenus'
  | 'comments'
  | 'commentAuthor'
  | 'tableHoverActions'
  | 'codeBlockWrap'
  | 'toolbarPosition'
  | 'variants'
> & {
  ariaLabel: string;
  blockHandle: boolean;
  floatingToolbar: NonNullable<EditorProps['floatingToolbar']>;
  loadError: string | null;
  placeholder: ReactNode;
  readOnly: boolean;
  slashMenu: NonNullable<EditorProps['slashMenu']>;
  statusBar: boolean;
  toolbar: NonNullable<EditorProps['toolbar']>;
};

function useWritingSurface(patterns: boolean, limit: number | undefined) {
  const [editor] = useLexicalComposerContext();
  return useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      return watchWritingHighlights(editor, patterns, limit);
    },
    [editor, patterns, limit]
  );
}

const subscribeToHydration = () => () => {};

/**
 * Server HTML must not accept typing: React would find text it did not render
 * and discard it. The ref opens the surface in the commit that attaches the
 * editor, so `onEditorReady` can already focus it.
 */
function useEditableAfterHydration() {
  const [editor] = useLexicalComposerContext();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      if (element && editor.isEditable()) element.contentEditable = 'true';
    },
    [editor]
  );
  return hydrated ? { ref } : { ref, contentEditable: false };
}

function DocumentSurface(props: EditorFrameProps) {
  const { blockHandle, tableHoverActions, readOnly, textPatterns, maxLength } =
    props;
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
      tableHoverActions={Boolean(tableHoverActions) && !readOnly}
    >
      <div
        ref={bind}
        className="relative mx-auto min-h-full w-full max-w-[var(--editor-column,100%)]"
      >
        <EditorDirection />
        <ContentEditable
          {...editable}
          onContextMenu={showMenu ? context.onContextMenu : undefined}
          aria-label={props.ariaLabel}
          data-table-label={table.label}
          className={cn(
            props.toolbar === 'compact'
              ? 'min-h-full py-2 ps-8 pe-4 text-base leading-7 outline-none sm:pe-5'
              : 'min-h-full py-4 ps-8 pe-4 text-base leading-7 outline-none sm:pe-5',
            props.contentClassName
          )}
        />
        {props.placeholder}
        <ChecklistCheckboxLayer />
        <CodeBlockControls />
        <CodeBlockPreviews />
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

function toolbarVariantOf(
  toolbar: EditorFrameProps['toolbar'],
  shown: boolean
) {
  if (!shown) return 'hidden';
  if (toolbar === 'compact') return 'compact';
  if (toolbar === true) return 'full';
  return 'custom';
}

const canvasToneClass = {
  background: 'bg-background text-foreground',
  surface: 'bg-surface text-surface-foreground',
  transparent: 'bg-transparent text-foreground',
} as const satisfies Record<EditorCanvas, string>;

function frameClass(
  compact: boolean,
  codeBlockWrap: boolean,
  className: string | undefined
) {
  return cn(
    'flex min-w-0 flex-col overflow-hidden border border-separator',
    compact ? 'rounded-lg shadow-none' : 'rounded-xl shadow-surface',
    !codeBlockWrap &&
      '[&_.heroui-code-block]:whitespace-pre! [&_.heroui-code-block]:[overflow-wrap:normal]!',
    className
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
        <DocumentSurface {...props} />
      )}
    </div>
  );
}

export function EditorFrame(props: EditorFrameProps) {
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
      props.variants?.floatingToolbar,
      props.variants?.heading,
      props.variants?.slashMenu,
    ]
  );
  const showToolbar = !loadError && !readOnly && Boolean(toolbar);
  const toolbarNode = showToolbar ? (
    <EditorToolbarSlot toolbar={toolbar} position={position} />
  ) : null;
  return (
    <EditorVariantsProvider value={variants}>
      <CompactSurfaceProvider compact={compact}>
        <div
          lang={locale}
          dir={direction}
          className={frameClass(compact, codeBlockWrap, props.className)}
          data-editor-frame=""
          data-editor-variant-table={variants.table}
          data-editor-variant-heading={variants.heading}
          data-editor-variant-floating-toolbar={variants.floatingToolbar}
          data-editor-variant-slash-menu={variants.slashMenu}
          data-toolbar-position={position}
          data-toolbar-variant={toolbarVariantOf(toolbar, showToolbar)}
          data-code-block-wrap={codeBlockWrap ? 'true' : 'false'}
          data-readonly={readOnly || loadError ? 'true' : undefined}
        >
          {!loadError && !showToolbar ? (
            <EditorChromePlate>
              <FindReplace />
            </EditorChromePlate>
          ) : null}
          {position === 'top' ? toolbarNode : null}
          <CanvasRegion {...props} canvas={canvas} />
          {position === 'bottom' ? toolbarNode : null}
          {(statusBar || limit !== undefined) && !loadError ? (
            <EditorChromePlate>
              <EditorStatusBar maxLength={limit} />
            </EditorChromePlate>
          ) : null}
          {props.children ? (
            <EditorChromePlate>{props.children}</EditorChromePlate>
          ) : null}
        </div>
      </CompactSurfaceProvider>
    </EditorVariantsProvider>
  );
}
