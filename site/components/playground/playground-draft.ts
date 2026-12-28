import {
  $getSelection,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  type EditorState,
  type LexicalEditor,
} from 'lexical';
import { useLayoutEffect, useSyncExternalStore } from 'react';
import {
  useHistoryState,
  useLocationProperty,
} from 'wouter/use-browser-location';
import { isInitializationUpdate } from '../../../src/editor-history.ts';
import { historyOf } from '../../../src/undo-state.ts';
import type { PlaygroundConfig } from '../../lib/playground-config.ts';
import {
  getSessionIdentity,
  onPrivateSnapshotReset,
} from '../../lib/session-module.ts';
import { type EditorPlace, readPlace } from './editor-place.ts';

type Snapshot = {
  state: EditorState;
  place: EditorPlace;
  undo: EditorState[];
  redo: EditorState[];
};

// Only an opaque number goes into history. The document and undo steps live
// in this JS realm, even when storage is blocked or a tab is duplicated.
const drafts = new Map<number, PlaygroundDraft>();
let nextId = 1;
let fromLogin: PlaygroundDraft | undefined;
let loginWatch: AbortController | undefined;
const generation = () => getSessionIdentity().generation;

function warn(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

function clearReturn() {
  loginWatch?.abort();
  loginWatch = undefined;
  fromLogin = undefined;
}

if (typeof window !== 'undefined')
  onPrivateSnapshotReset(() => {
    drafts.clear();
    clearReturn();
    window.removeEventListener('beforeunload', warn);
  });

export class PlaygroundDraft {
  readonly owner = generation();
  snapshot?: Snapshot;
  panelOpen = true;
  suggestRun = 0;
  href = '';
  revision = 0;

  constructor(
    readonly id: number,
    public config: PlaygroundConfig
  ) {}

  reset() {
    this.revision++;
    this.snapshot = undefined;
    this.suggestRun = 0;
    drafts.delete(this.id);
    if (!drafts.size) window.removeEventListener('beforeunload', warn);
  }

  watch(editor: LexicalEditor) {
    const revision = this.revision;
    let selected = editor.getEditorState();
    const stop = editor.registerUpdateListener(
      ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        if (this.owner !== generation() || this.revision !== revision) return;
        if (
          !drafts.has(this.id) &&
          dirtyElements.size + dirtyLeaves.size &&
          !isInitializationUpdate(tags)
        ) {
          drafts.set(this.id, this);
          window.addEventListener('beforeunload', warn);
        }
        // Clicking the header clears the range. Retain the immutable state and
        // compute block offsets only once, just before the editor goes away.
        if (editorState.read(() => $isRangeSelection($getSelection())))
          selected = editorState;
      }
    );
    return () => {
      stop();
      if (drafts.get(this.id) !== this || this.revision !== revision) return;
      const history = historyOf(editor);
      this.snapshot = {
        state: editor.getEditorState(),
        place: readPlace(editor, selected),
        undo: history?.undoStack.map((step) => step.editorState) ?? [],
        redo: history?.redoStack.map((step) => step.editorState) ?? [],
      };
    };
  }
}

// Lexical history entries point to their editor. Keep only immutable states
// while away and bind them to the new instance after it opens the document.
export function resumeHistory(editor: LexicalEditor, snapshot: Snapshot) {
  const history = historyOf(editor);
  if (!history) return;
  const entry = (editorState: EditorState) => ({ editor, editorState });
  history.undoStack = snapshot.undo.map(entry);
  history.redoStack = snapshot.redo.map(entry);
  editor.dispatchCommand(CAN_UNDO_COMMAND, !!history.undoStack.length);
  editor.dispatchCommand(CAN_REDO_COMMAND, !!history.redoStack.length);
}

export function useDraftEntry() {
  const owner = useSyncExternalStore(
    onPrivateSnapshotReset,
    generation,
    () => 0
  );
  const state = useHistoryState<{ playgroundEntry?: number } | null>();
  // The header's next=/playground doesn't include the configuration query.
  const returning =
    fromLogin &&
    location.pathname === new URL(fromLogin.href).pathname &&
    (location.href === fromLogin.href ||
      [...new URLSearchParams(location.search).keys()].every(
        (key) => key === 'ui'
      ));
  const id =
    state?.playgroundEntry ?? (returning ? fromLogin?.id : undefined) ?? nextId;
  return { key: `${owner}-${id}`, id, draft: drafts.get(id) };
}

// Only treat a direct return from this login as a continuation. A later
// visit through another page, or a new preset link, opens its own document.
function rememberReturn(draft: PlaygroundDraft) {
  if (
    drafts.get(draft.id) !== draft ||
    !location.pathname.endsWith('/login') ||
    new URLSearchParams(location.search).get('next') !== '/playground'
  )
    return;
  fromLogin = draft;
  loginWatch = new AbortController();
  const destination = new URL(draft.href).pathname;
  const leave = () => {
    if (
      !location.pathname.endsWith('/login') &&
      location.pathname !== destination
    )
      clearReturn();
  };
  for (const event of ['pushState', 'replaceState', 'popstate']) {
    window.addEventListener(event, leave, { signal: loginWatch.signal });
  }
}

export function useDraftRoute(draft: PlaygroundDraft) {
  const href = useLocationProperty(
    () => location.href,
    () => ''
  );
  useLayoutEffect(() => {
    nextId = Math.max(nextId, draft.id + 1);
    if (history.state?.playgroundEntry !== draft.id) {
      history.replaceState(
        { ...history.state, playgroundEntry: draft.id },
        '',
        draft === fromLogin ? draft.href : location.href
      );
    }
    clearReturn();
    draft.href = location.href;
    return () => rememberReturn(draft);
  }, [draft, href]);
}
