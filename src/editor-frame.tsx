import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { type ReactNode, useCallback, useContext } from 'react';
import { useLocale } from 'react-aria-components';
import { useBlockContextMenu } from './block-context-menu.tsx';
import { ChecklistCheckboxLayer } from './checklist-checkboxes.tsx';
import { cn } from './cn.ts';
import { CodeBlockControls } from './code-controls.tsx';
import { CodeBlockPreviews } from './code-previews.tsx';
import { characterLimit } from './document-stats.ts';
import type { EditorProps } from './editor-config.ts';
import { EditorContent } from './editor-content.tsx';
import { EditorDirection } from './editor-direction.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { EditorStatusBar } from './editor-status-bar.tsx';
import { FindReplace } from './find-replace.tsx';
import { FloatingToolbar } from './floating-toolbar.tsx';
import { InsertOptions } from './insert-options.ts';
import { SlashMenu } from './slash-menu.tsx';
import { SuggestionMenu } from './suggestion-menu.tsx';
import { EditorToolbar } from './toolbar.tsx';
import { SuggestionMenus } from './trigger-menus.tsx';
import { watchWritingHighlights } from './writing-highlights.ts';

type EditorFrameProps = Pick<
  EditorProps,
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
            'min-h-full py-4 ps-8 pe-4 text-base leading-7 outline-none sm:pe-5',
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

export function EditorFrame(props: EditorFrameProps) {
  const { toolbar, readOnly, loadError, statusBar, maxLength } = props;
  const limit = characterLimit(maxLength);
  const codeBlockWrap = props.codeBlockWrap ?? true;
  const { locale, direction } = useLocale();
  return (
    <div
      lang={locale}
      dir={direction}
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border border-separator bg-surface text-surface-foreground shadow-surface',
        !codeBlockWrap &&
          '[&_.heroui-code-block]:whitespace-pre! [&_.heroui-code-block]:[overflow-wrap:normal]!',
        props.className
      )}
      data-editor-frame=""
      data-code-block-wrap={codeBlockWrap ? 'true' : 'false'}
      data-readonly={readOnly || loadError ? 'true' : undefined}
    >
      {!loadError && <EditorControls toolbar={toolbar} readOnly={readOnly} />}
      {loadError ? (
        <p className="px-5 py-6 text-sm text-danger" role="alert">
          {loadError}
        </p>
      ) : (
        <DocumentSurface {...props} />
      )}
      {(statusBar || limit !== undefined) && !loadError ? (
        <EditorStatusBar maxLength={limit} />
      ) : null}
      {props.children}
    </div>
  );
}

function EditorControls({
  toolbar,
  readOnly,
}: Pick<EditorFrameProps, 'toolbar' | 'readOnly'>) {
  if (readOnly || !toolbar) return <FindReplace />;
  if (toolbar === true) return <EditorToolbar />;
  // EditorToolbar already provides the search panel in standalone composers.
  if (toolbar.type === EditorToolbar) return toolbar;
  return (
    <>
      {toolbar}
      <FindReplace />
    </>
  );
}
