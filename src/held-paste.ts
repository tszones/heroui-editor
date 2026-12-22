import {
  $isEventFromEmbeddedInput,
  COMMAND_PRIORITY_CRITICAL,
  type LexicalEditor,
  PASTE_COMMAND,
} from 'lexical';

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
  return editor.registerCommand(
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
      const late = new Promise((resolve) => setTimeout(resolve, patience));
      void Promise.race([ready, late]).then(() =>
        editor.getRootElement()?.dispatchEvent(paste)
      );
      return true;
    },
    COMMAND_PRIORITY_CRITICAL
  );
}
