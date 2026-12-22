import {
  $createParagraphNode,
  $getRoot,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
} from 'lexical';
import { applyInitialState } from './editor-history.ts';
import { $isBlankDocument } from './empty-document.ts';

const PREFIX = 'heroui-editor:draft:';
const DELAY = 400;

/** Private windows and blocked storage throw; writing must go on. */
function attempt<T>(run: () => T): T | null {
  try {
    return run();
  } catch {
    return null;
  }
}

const read = (key: string) => attempt(() => localStorage.getItem(PREFIX + key));

function write(editor: LexicalEditor, key: string) {
  const state = editor.getEditorState();
  attempt(() =>
    state.read($isBlankDocument)
      ? localStorage.removeItem(PREFIX + key)
      : localStorage.setItem(PREFIX + key, JSON.stringify(state.toJSON()))
  );
}

/** What an earlier visit left, or an empty document. */
function restore(editor: LexicalEditor, key: string, replace: boolean) {
  const saved = read(key);
  if (saved) {
    const isOpen = attempt(() => {
      applyInitialState(editor, saved);
      return true;
    });
    if (isOpen) return;
    attempt(() => localStorage.removeItem(PREFIX + key));
  }
  if (!replace) return;
  editor.update(
    () => {
      $getRoot().clear().append($createParagraphNode());
    },
    { tag: HISTORY_MERGE_TAG }
  );
}

/**
 * Keeps unsent text in this browser under `key` and brings it back. Sending
 * empties the document, which also removes the draft.
 */
export function registerDraft(
  editor: LexicalEditor,
  key: string,
  replace: boolean
): () => void {
  restore(editor, key, replace);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    write(editor, key);
  };
  const stop = editor.registerUpdateListener(
    ({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
      clearTimeout(timer);
      timer = setTimeout(flush, DELAY);
    }
  );
  // Phones close a page without `beforeunload`.
  const hidden = () => {
    if (document.visibilityState === 'hidden') flush();
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', hidden);
  return () => {
    stop();
    flush();
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('visibilitychange', hidden);
  };
}
