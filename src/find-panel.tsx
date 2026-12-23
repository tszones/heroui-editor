import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { LexicalEditor } from 'lexical';
import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import type { EditorPanelProps } from './editor-panel.tsx';
import { takesFocus } from './editor-panel-focus.ts';
import {
  closeFind,
  findSession,
  type SearchSession,
  sharedFindSession,
} from './find-command.ts';
import { $findResults, type FindResult } from './find-excerpt.ts';
import { isComposingKey } from './ime.ts';
import { letterOf } from './key-letter.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { hasCommandKey } from './platform.ts';
import { EditorPanel } from './side-panel.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useFindMatches } from './use-find-matches.ts';

export interface FindState {
  editor: LexicalEditor;
  query: string;
  setQuery: (query: string) => void;
  matchCase: boolean;
  setMatchCase: (matchCase: boolean) => void;
  wholeWord: boolean;
  setWholeWord: (wholeWord: boolean) => void;
  count: number;
  /** Current match, starting at 0. */
  index: number;
  next: () => void;
  previous: () => void;
  goTo: (index: number) => void;
  /** False in a read-only document. */
  canReplace: boolean;
  /** The replace field was asked for, by shortcut or by `setReplacing`. */
  isReplacing: boolean;
  setReplacing: (isReplacing: boolean) => void;
  replacement: string;
  setReplacement: (replacement: string) => void;
  /** Replaces the current match. */
  replace: () => void;
  /** Replaces every match in one undo step. */
  replaceAll: () => void;
  /** The first matches with the words around them. */
  results: (limit: number) => FindResult[];
  close: () => void;
}

interface FieldState {
  /** Changes when the find shortcut asks for the field again. */
  focus: number;
  autoFocus: boolean;
}

const FindContext = createContext<(FindState & { field: FieldState }) | null>(
  null
);

function useFindContext() {
  const state = useContext(FindContext);
  if (!state) throw new Error('useFind must run inside FindPanel.');
  return state;
}

/** State and actions of the surrounding `FindPanel`. */
export function useFind(): FindState {
  return useFindContext();
}

/** @internal */
export const useFindField = () => useFindContext().field;

/**
 * The last replacement disables its button, which would drop the focus.
 * Mounted while there is nothing to replace.
 */
function KeepFocus({ replaced }: { replaced: RefObject<boolean> }) {
  return (
    <span
      ref={(element) => {
        if (!element || !replaced.current) return;
        replaced.current = false;
        const { activeElement } = document;
        if (activeElement === document.body || isDisabled(activeElement))
          element.closest('section')?.querySelector('input')?.focus();
      }}
      hidden
    />
  );
}

const isDisabled = (element: Element | null) =>
  Boolean(element?.matches(':disabled'));

function useFindState(
  session: SearchSession,
  autoFocus: boolean,
  replaced: RefObject<boolean>
) {
  const editor = useEditorComposer();
  const editable = useLexicalEditable();
  const find = useFindMatches(editor, session.text, session.focus);
  const [isReplacing, setReplacing] = useState(session.replace);
  const [replacement, setReplacement] = useState('');
  const { state, matches } = find;
  const results = useCallback(
    (limit: number) => state.read(() => $findResults(matches, limit)),
    [state, matches]
  );
  const replace = (all: boolean) => {
    find.replace(replacement, all);
    replaced.current = true;
  };
  const value = {
    editor,
    query: find.text,
    setQuery: find.search,
    matchCase: find.matchCase,
    setMatchCase: find.toggle,
    wholeWord: find.wholeWord,
    setWholeWord: find.toggleWord,
    count: find.count,
    index: find.index,
    next: () => find.move(1),
    previous: () => find.move(-1),
    goTo: find.goTo,
    canReplace: editable,
    isReplacing: isReplacing && editable,
    setReplacing,
    replacement,
    setReplacement,
    replace: () => replace(false),
    replaceAll: () => replace(true),
    results,
    close: () => closeFind(editor),
    field: { focus: session.focus, autoFocus },
  };
  return { value, mark: find.mark };
}

export interface FindPanelProps
  extends Omit<EditorPanelProps, 'aria-label' | 'children' | 'onClose'> {
  'aria-label'?: string;
  children?: ReactNode | ((find: FindState) => ReactNode);
}

function OpenFindPanel({
  session,
  children,
  onKeyDown,
  ...props
}: FindPanelProps & { session: SearchSession }) {
  const { find: labels } = useEditorMessages();
  const { keepOpen } = useContext(OverlayContext);
  const editor = useEditorComposer();
  const replaced = useRef(false);
  const { value, mark } = useFindState(
    session,
    takesFocus(editor, keepOpen),
    replaced
  );
  const selectQuery = (event: KeyboardEvent<HTMLElement>) => {
    if (isComposingKey(event) || !hasCommandKey(event)) return;
    if (event.altKey || letterOf(event) !== 'f') return;
    event.preventDefault();
    const field = event.currentTarget.querySelector('input');
    field?.focus();
    field?.select();
  };
  return (
    <FindContext.Provider value={value}>
      <EditorPanel
        role="search"
        aria-label={labels.inDocument}
        {...props}
        onClose={value.close}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented) selectQuery(event);
        }}
      >
        {value.count ? null : <KeepFocus replaced={replaced} />}
        <span ref={mark} hidden />
        {typeof children === 'function' ? children(value) : children}
      </EditorPanel>
    </FindContext.Provider>
  );
}

/**
 * Find and replace without a look. It opens with the find shortcut or
 * `openFind`, marks the matches, and closes with Escape. Pass it to
 * `Editor` as `findPanel`.
 */
export function FindPanel(props: FindPanelProps) {
  // Lexical's hook below would fail first, with a message of its own.
  useEditorComposer();
  const { keepOpen } = useContext(OverlayContext);
  const session = useLexicalSubscription(
    keepOpen ? sharedFindSession : findSession
  );
  return session ? (
    <OpenFindPanel key={session.id} session={session} {...props} />
  ) : null;
}
