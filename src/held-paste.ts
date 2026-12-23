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
}

/** Finds the place again in a text that has changed. Asked for by a paste. */
const places = demandStore(() => import('./held-place.ts'));

/** After this the paste goes in as Lexical reads it. */
const patience = 2000;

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

/**
 * Keeps a paste until the converters are there. `loading` is null when there is
 * nothing to wait for. A browser empties the clipboard data once the event is
 * over, so the paste that follows carries a copy.
 */
export function holdPaste(
  editor: LexicalEditor,
  loading: () => Promise<unknown> | null
): () => void {
  const released = new WeakSet<Event>();
  let held: Held[] = [];
  /** Every document since the first of them. */
  let states: EditorState[] = [];
  const go = () => {
    const root = editor.getRootElement();
    if (!root || !held.length) return;
    // A word that is being composed would break off.
    if (editor.isComposing())
      root.addEventListener('compositionend', () => setTimeout(go), {
        once: true,
      });
    else {
      const part = places.read();
      if ('module' in part) part.module.release(editor, held, states);
      else releasePlainly(editor, held);
      held = [];
      states = [];
    }
  };
  const stopWatching = editor.registerUpdateListener(({ editorState }) => {
    if (held.length) states.push(editorState);
  });
  const stop = editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const data = 'clipboardData' in event ? event.clipboardData : null;
      if (!data || released.has(event) || !editor.isEditable()) return false;
      if ($isEventFromEmbeddedInput(event)) return false;
      // Without it, as in jsdom, nothing can be pasted a second time.
      if (typeof ClipboardEvent === 'undefined') return false;
      const ready = loading();
      if (!ready) return false;
      const paste = new ClipboardEvent('paste', { cancelable: true });
      // Firefox drops the data handed to the constructor.
      Object.defineProperty(paste, 'clipboardData', { value: copyOf(data) });
      released.add(paste);
      event.preventDefault();
      const from = editor.getEditorState();
      if (!held.length) states = [from];
      held.push({ paste, at: $getSelection()?.clone() ?? null, from });
      const place = places.start();
      const late = new Promise((resolve) => setTimeout(resolve, patience));
      void Promise.race([ready, late])
        .then(() => place)
        .then(go);
      return true;
    },
    COMMAND_PRIORITY_CRITICAL
  );
  return () => {
    stop();
    stopWatching();
    held = [];
  };
}
