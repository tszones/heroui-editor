import { DRAG_DROP_PASTE } from '@lexical/rich-text';
import { mergeRegister } from '@lexical/utils';
import {
  $getNodeByKey,
  $getSelection,
  $isEventFromEmbeddedInput,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  COMMAND_PRIORITY_CRITICAL,
  type EditorState,
  type LexicalEditor,
  PASTE_COMMAND,
} from 'lexical';
import { demandStore } from './demand-store.ts';

/** What was pasted, where, and the document at that moment. */
export interface Held {
  paste: ClipboardEvent;
  at: BaseSelection | null;
  from: EditorState;
  isDue?: boolean;
}

/** Finds the place again in a text that has changed. Asked for by a paste. */
const places = demandStore(() => import('./held-place.ts'));

/** After this the paste goes in as Lexical reads it. */
const patience = 2000;

/** So many steps back a place is found again. A file can wait for an hour. */
const steps = 500;

/** What the editor reads. WebKit can hold text and still list no types. */
const formats = [
  'text/plain',
  'text/html',
  'text/markdown',
  'text/uri-list',
  'text/rtf',
  'application/x-lexical-editor',
];

function copyOf(data: DataTransfer): DataTransfer {
  const copy = new DataTransfer();
  for (const type of new Set([...formats, ...data.types])) {
    const value = data.getData(type);
    if (value) copy.setData(type, value);
  }
  for (const file of data.files) copy.items.add(file);
  return copy;
}

const isThere = (selection: BaseSelection | null) =>
  $isRangeSelection(selection) &&
  [selection.anchor, selection.focus].every(({ key }) => $getNodeByKey(key));

/** Without a connection: where it was pasted, as well as that can be told. */
function releasePlainly(editor: LexicalEditor, held: Held[]): void {
  editor.update(() => {
    const now = $getSelection()?.clone() ?? null;
    for (const { paste, at } of held) {
      if (at && isThere(at)) $setSelection(at.clone());
      editor.dispatchCommand(PASTE_COMMAND, paste);
    }
    const moved = now && !held.some(({ at }) => at?.is(now));
    if (moved && isThere(now)) $setSelection(now);
  });
}

/** The second time they come by, they go in. */
const released = new WeakSet<Event>();

const afterWord = (root: HTMLElement, run: () => void) =>
  root.addEventListener('compositionend', () => setTimeout(run), {
    once: true,
  });

/** Without it, as in jsdom, nothing can be pasted a second time. */
const canHold = () => typeof ClipboardEvent !== 'undefined';

const pause = (time?: number) =>
  new Promise((resolve) => setTimeout(resolve, time));

function pasteOf(data: DataTransfer): ClipboardEvent {
  const paste = new ClipboardEvent('paste', { cancelable: true });
  // Firefox drops the data handed to the constructor.
  Object.defineProperty(paste, 'clipboardData', { value: data });
  return paste;
}

function dataOf(files: readonly File[]): DataTransfer {
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  return data;
}

/** Word and spreadsheets add a picture of the text; the text matters. */
const isOnlyFiles = (data: DataTransfer) =>
  data.files.length > 0 && !data.getData('text/plain').trim();

/**
 * Keeps a paste until the converters are there. `loading` is null when there is
 * nothing to wait for. A browser empties the clipboard data once the event is
 * over, so the paste that follows carries a copy.
 */
export function holdPaste(
  editor: LexicalEditor,
  loading: () => Promise<unknown> | null,
  loadingFiles: () => Promise<unknown> | null = () => null
): () => void {
  let held: Held[] = [];
  /** Every document since the first of them. */
  let states: EditorState[] = [];
  const go = () => {
    const root = editor.getRootElement();
    const due = held.filter(({ isDue }) => isDue);
    if (!root || !due.length) return;
    // A word that is being composed would break off.
    if (editor.isComposing()) afterWord(root, go);
    else {
      const part = places.read();
      if ('module' in part && states.length <= steps)
        part.module.release(editor, due, states);
      else releasePlainly(editor, due);
      held = held.filter(({ isDue }) => !isDue);
      if (!held.length) states = [];
    }
  };
  const stopWatching = editor.registerUpdateListener(({ editorState }) => {
    if (held.length && states.length <= steps) states.push(editorState);
  });
  const hold = (
    data: DataTransfer,
    ready: Promise<unknown>,
    limit?: number
  ) => {
    const paste = pasteOf(data);
    released.add(paste);
    const from = editor.getEditorState();
    if (!held.length) states = [from];
    const one: Held = { paste, at: $getSelection()?.clone() ?? null, from };
    held.push(one);
    const place = places.start();
    const wait = limit ? Promise.race([ready, pause(limit)]) : ready;
    void Promise.all([wait, place])
      // A part that has just arrived listens after the next render.
      .then(() => pause())
      .then(() => {
        one.isDue = true;
        go();
      });
  };
  const stop = mergeRegister(
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        const data = 'clipboardData' in event ? event.clipboardData : null;
        if (!data || released.has(event) || !editor.isEditable()) return false;
        if ($isEventFromEmbeddedInput(event) || !canHold()) return false;
        const files = isOnlyFiles(data) ? loadingFiles() : null;
        const ready = files ?? loading();
        if (!ready) return false;
        event.preventDefault();
        hold(copyOf(data), ready, files ? undefined : patience);
        return true;
      },
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      DRAG_DROP_PASTE,
      (files) => {
        const ready = editor.isEditable() && canHold() ? loadingFiles() : null;
        if (!ready) return false;
        hold(dataOf(files), ready);
        return true;
      },
      COMMAND_PRIORITY_CRITICAL
    )
  );
  return () => {
    stop();
    stopWatching();
    held = [];
  };
}
