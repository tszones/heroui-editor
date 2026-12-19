import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import {
  type ComponentPropsWithoutRef,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
} from 'react';
import { useLocale } from 'react-aria-components';
import { useBlockContextMenu } from './block-context-menu.tsx';
import { ChecklistCheckboxLayer } from './checklist-checkboxes.tsx';
import { cn } from './cn.ts';
import { CodeBlockControls } from './code-controls.tsx';
import { CodeBlockPreviews } from './code-previews.tsx';
import { characterLimit } from './document-stats.ts';
import {
  type EditorCanvas,
  type EditorProps,
  resolveEditorCanvas,
  type ToolbarPosition,
} from './editor-config.ts';
import { EditorContent } from './editor-content.tsx';
import { EditorDirection } from './editor-direction.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { EditorStatusBar } from './editor-status-bar.tsx';
import { CompactSurfaceProvider } from './editor-surface.tsx';
import { FindReplace } from './find-replace.tsx';
import { FloatingToolbar } from './floating-toolbar.tsx';
import { InsertOptions } from './insert-options.ts';
import { SlashMenu } from './slash-menu.tsx';
import { SuggestionMenu } from './suggestion-menu.tsx';
import { EditorToolbar, ToolbarLayoutProvider } from './toolbar.tsx';
import { SuggestionMenus } from './trigger-menus.tsx';
import { watchWritingHighlights } from './writing-highlights.ts';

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
> & {
  ariaLabel: string;
  blockHandle: boolean;
  floatingToolbar: boolean;
  loadError: string | null;
  placeholder: ReactNode;
  readOnly: boolean;
  slashMenu: boolean;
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

function DocumentSurface(props: EditorFrameProps) {
  const { blockHandle, tableHoverActions, readOnly, textPatterns, maxLength } =
    props;
  const bind = useWritingSurface(
    Boolean(textPatterns),
    characterLimit(maxLength)
  );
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

function WritingMenus(props: EditorFrameProps) {
  const { emoji } = useContext(InsertOptions);
  const { mentions, completions, suggestionMenus } = props;
  const customSlash = suggestionMenus?.some(
    (menu) => menu.trigger === '/' && !menu.disabled
  );
  return (
    <>
      {emoji || mentions?.length || completions?.length ? (
        <SuggestionMenu
          emoji={emoji}
          mentions={mentions}
          completions={completions}
          excludedMenus={suggestionMenus}
        />
      ) : null}
      {props.floatingToolbar ? (
        <FloatingToolbar
          comments={props.comments}
          commentAuthor={props.commentAuthor}
        />
      ) : null}
      {props.slashMenu && !customSlash ? <SlashMenu /> : null}
      {suggestionMenus ? <SuggestionMenus menus={suggestionMenus} /> : null}
    </>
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

/**
 * Plate under translucent toolbar and status fills. It stays on surface
 * tokens so those bars do not pick up the writing-area color.
 */
const editorChromeClass = 'bg-surface text-surface-foreground';

const canvasToneClass = {
  background: 'bg-background text-foreground',
  surface: 'bg-surface text-surface-foreground',
  transparent: 'bg-transparent text-foreground',
} as const satisfies Record<EditorCanvas, string>;

function ChromePlate({
  children,
  className,
  ...rest
}: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...rest}
      className={cn('min-w-0 shrink-0', editorChromeClass, className)}
    >
      {children}
    </div>
  );
}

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
  const showToolbar = !loadError && !readOnly && Boolean(toolbar);
  const toolbarNode = showToolbar ? (
    <ToolbarSlot toolbar={toolbar} position={position} />
  ) : null;
  return (
    <CompactSurfaceProvider compact={compact}>
      <div
        lang={locale}
        dir={direction}
        className={frameClass(compact, codeBlockWrap, props.className)}
        data-editor-frame=""
        data-toolbar-position={position}
        data-toolbar-variant={toolbarVariantOf(toolbar, showToolbar)}
        data-code-block-wrap={codeBlockWrap ? 'true' : 'false'}
        data-readonly={readOnly || loadError ? 'true' : undefined}
      >
        {!loadError && !showToolbar ? (
          <ChromePlate>
            <FindReplace />
          </ChromePlate>
        ) : null}
        {position === 'top' ? toolbarNode : null}
        <CanvasRegion {...props} canvas={canvas} />
        {position === 'bottom' ? toolbarNode : null}
        {(statusBar || limit !== undefined) && !loadError ? (
          <ChromePlate>
            <EditorStatusBar maxLength={limit} />
          </ChromePlate>
        ) : null}
        {props.children ? <ChromePlate>{props.children}</ChromePlate> : null}
      </div>
    </CompactSurfaceProvider>
  );
}

function ToolbarSlot({
  toolbar,
  position,
}: {
  toolbar: EditorFrameProps['toolbar'];
  position: ToolbarPosition;
}) {
  return (
    <ChromePlate data-toolbar-slot="">
      <ToolbarLayoutProvider
        variant={toolbar === 'compact' ? 'compact' : 'full'}
        position={position}
      >
        <ToolbarBody toolbar={toolbar} position={position} />
      </ToolbarLayoutProvider>
    </ChromePlate>
  );
}

function ToolbarBody({
  toolbar,
  position,
}: {
  toolbar: EditorFrameProps['toolbar'];
  position: ToolbarPosition;
}) {
  if (toolbar === true || toolbar === 'compact') return <EditorToolbar />;
  if (isValidElement(toolbar) && toolbar.type === EditorToolbar) return toolbar;
  const find = <FindReplace />;
  if (position === 'bottom') {
    return (
      <>
        {find}
        {toolbar}
      </>
    );
  }
  return (
    <>
      {toolbar}
      {find}
    </>
  );
}
