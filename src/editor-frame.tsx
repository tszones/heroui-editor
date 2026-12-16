import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { type ReactNode, useCallback, useContext } from 'react';
import { useLocale } from 'react-aria-components';
import { useBlockContextMenu } from './block-context-menu.tsx';
import { cn } from './cn.ts';
import { CodeBlockControls } from './code-controls.tsx';
import { CodeBlockPreviews } from './code-previews.tsx';
import { characterLimit } from './document-stats.ts';
import type { EditorProps } from './editor-config.ts';
import { EditorContent } from './editor-content.tsx';
import { EditorStatusBar } from './editor-status-bar.tsx';
import { FindReplace } from './find-replace.tsx';
import { FloatingToolbar } from './floating-toolbar.tsx';
import { InsertOptions } from './insert-options.ts';
import { SlashMenu } from './slash-menu.tsx';
import { SuggestionMenu } from './suggestion-menu.tsx';
import { EditorToolbar } from './toolbar.tsx';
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
  const {
    blockHandle,
    mentions,
    completions,
    readOnly,
    textPatterns,
    maxLength,
  } = props;
  const { emoji } = useContext(InsertOptions);
  const bind = useWritingSurface(
    Boolean(textPatterns),
    characterLimit(maxLength)
  );
  const context = useBlockContextMenu();
  const showMenu = props.contextMenu && !readOnly;
  return (
    <EditorContent blockHandle={blockHandle && !readOnly}>
      <div
        ref={bind}
        className="relative mx-auto min-h-full w-full max-w-[var(--editor-column,100%)]"
      >
        <ContentEditable
          onContextMenu={showMenu ? context.onContextMenu : undefined}
          aria-label={props.ariaLabel}
          className={cn(
            'min-h-full px-4 py-4 text-[0.9375rem] leading-7 outline-none sm:px-5',
            blockHandle && 'ps-14',
            props.contentClassName
          )}
        />
        {props.placeholder}
        <CodeBlockControls />
        <CodeBlockPreviews />
      </div>
      {readOnly ? null : (
        <>
          {showMenu && context.menu}
          {emoji || mentions?.length || completions?.length ? (
            <SuggestionMenu
              emoji={emoji}
              mentions={mentions}
              completions={completions}
            />
          ) : null}
          {props.floatingToolbar ? <FloatingToolbar /> : null}
          {props.slashMenu ? <SlashMenu /> : null}
        </>
      )}
    </EditorContent>
  );
}

export function EditorFrame(props: EditorFrameProps) {
  const { toolbar, readOnly, loadError, statusBar, maxLength } = props;
  const limit = characterLimit(maxLength);
  const { locale, direction } = useLocale();
  return (
    <div
      lang={locale}
      dir={direction}
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border border-separator bg-surface',
        props.className
      )}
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
