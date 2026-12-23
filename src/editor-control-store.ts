import { mergeRegister } from '@lexical/utils';
import {
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
} from 'lexical';
import { undoStateOf } from './undo-state.ts';
import {
  type SelectionState,
  selectionStateOf,
} from './use-selection-state.ts';

/** Toolbar snapshot. Selectors subscribe to this instead of the whole editor. */
export interface EditorControlState {
  selection: SelectionState;
  canUndo: boolean;
  canRedo: boolean;
  editable: boolean;
}

interface ControlStore {
  canUndo: boolean;
  canRedo: boolean;
  snapshot: EditorControlState;
  listeners: Set<() => void>;
  unsubscribe: () => void;
}

const stores = new WeakMap<LexicalEditor, ControlStore>();
const detached = new WeakMap<LexicalEditor, EditorControlState>();

function sameSelection(left: SelectionState, right: SelectionState): boolean {
  const keys = Object.keys(left) as (keyof SelectionState)[];
  return keys.every((key) => left[key] === right[key]);
}

function createSnapshot(
  editor: LexicalEditor,
  canUndo: boolean,
  canRedo: boolean,
  previous?: SelectionState
): EditorControlState {
  const read = selectionStateOf(editor.getEditorState());
  const selection = previous && sameSelection(previous, read) ? previous : read;
  return {
    selection,
    canUndo,
    canRedo,
    editable: editor.isEditable(),
  };
}

const sameState = (left: EditorControlState, right: EditorControlState) =>
  left.selection === right.selection &&
  left.canUndo === right.canUndo &&
  left.canRedo === right.canRedo &&
  left.editable === right.editable;

function publish(editor: LexicalEditor, store: ControlStore) {
  const next = createSnapshot(
    editor,
    store.canUndo,
    store.canRedo,
    store.snapshot.selection
  );
  const current = store.snapshot;
  if (sameState(current, next)) return;
  store.snapshot = next;
  for (const listener of [...store.listeners]) listener();
}

/** What changed while nobody listened counts too. */
function currentSnapshot(
  editor: LexicalEditor,
  before?: EditorControlState
): EditorControlState {
  const undo = undoStateOf(editor);
  const next = createSnapshot(
    editor,
    undo?.canUndo ?? before?.canUndo ?? false,
    undo?.canRedo ?? before?.canRedo ?? false,
    before?.selection
  );
  return before && sameState(before, next) ? before : next;
}

function ensureStore(editor: LexicalEditor): ControlStore {
  const existing = stores.get(editor);
  if (existing) return existing;

  const snapshot = currentSnapshot(editor, detached.get(editor));
  detached.delete(editor);
  const store: ControlStore = {
    canUndo: snapshot.canUndo,
    canRedo: snapshot.canRedo,
    snapshot,
    listeners: new Set(),
    unsubscribe: () => undefined,
  };
  store.unsubscribe = mergeRegister(
    editor.registerUpdateListener(() => publish(editor, store)),
    editor.registerEditableListener(() => publish(editor, store)),
    editor.registerCommand(
      CAN_UNDO_COMMAND,
      (payload) => {
        store.canUndo = payload;
        publish(editor, store);
        return false;
      },
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      CAN_REDO_COMMAND,
      (payload) => {
        store.canRedo = payload;
        publish(editor, store);
        return false;
      },
      COMMAND_PRIORITY_LOW
    )
  );
  stores.set(editor, store);
  // The document can change while no toolbar is shown.
  publish(editor, store);
  return store;
}

/** Stable between updates so `useSyncExternalStore` does not loop. */
export function getEditorControlSnapshot(
  editor: LexicalEditor
): EditorControlState {
  const store = stores.get(editor);
  if (store) return store.snapshot;
  let snapshot = detached.get(editor);
  if (!snapshot) {
    snapshot = currentSnapshot(editor);
    detached.set(editor, snapshot);
  }
  return snapshot;
}

export function subscribeEditorControls(
  editor: LexicalEditor,
  onStoreChange: () => void
): () => void {
  const store = ensureStore(editor);
  store.listeners.add(onStoreChange);
  return () => {
    store.listeners.delete(onStoreChange);
    if (store.listeners.size > 0) return;
    store.unsubscribe();
    stores.delete(editor);
    detached.set(editor, store.snapshot);
  };
}
