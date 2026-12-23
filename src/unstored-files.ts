import type { LexicalEditor } from 'lexical';

interface FileStores {
  checks: Set<() => boolean>;
  listeners: Set<() => void>;
}

const editors = new WeakMap<LexicalEditor, FileStores>();

function storesOf(editor: LexicalEditor): FileStores {
  let stores = editors.get(editor);
  if (!stores) {
    stores = { checks: new Set(), listeners: new Set() };
    editors.set(editor, stores);
  }
  return stores;
}

/**
 * For whatever stores the files in the text. `hasUnstored` tells whether one of
 * them has no address yet; call the returned function when that may change.
 */
export function registerFileStore(
  editor: LexicalEditor,
  hasUnstored: () => boolean
): () => void {
  const { checks, listeners } = storesOf(editor);
  checks.add(hasUnstored);
  return () => {
    for (const listener of listeners) listener();
  };
}

const held = new WeakMap<LexicalEditor, { count: number; tell: () => void }>();

/**
 * For a file that is not in the text yet, because the block that asked for it
 * only gets the address. Call the returned function once the block has it.
 */
export function holdMessage(editor: LexicalEditor): () => void {
  const files = held.get(editor) ?? { count: 0, tell: () => {} };
  if (!held.has(editor)) {
    held.set(editor, files);
    files.tell = registerFileStore(editor, () => files.count > 0);
  }
  files.count += 1;
  files.tell();
  return () => {
    files.count -= 1;
    files.tell();
  };
}

/** Sending now would lose a file that is on its way, or that failed. */
export function hasUnstoredFiles(editor: LexicalEditor): boolean {
  return [...storesOf(editor).checks].some((check) => check());
}

export function subscribeToFiles(
  editor: LexicalEditor,
  listener: () => void
): () => void {
  const { listeners } = storesOf(editor);
  listeners.add(listener);
  // Taking the file out of the text counts as well.
  const stop = editor.registerUpdateListener(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
}
