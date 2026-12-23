import {
  $getSelection,
  type LexicalEditor,
  type SerializedEditorState,
} from 'lexical';
import {
  applyInitialState,
  INITIAL_STATE_TAG,
  SEED_TAG,
} from './editor-history.ts';
import { markdownAccess } from './markdown-registry.ts';

/** A saved document is a JSON object. Any other text is Markdown. */
export function isSavedDocument(text: string): boolean {
  return /^\s*\{\s*["}]/.test(text);
}

export const isMarkdown = (value: unknown): value is string =>
  typeof value === 'string' && value !== '' && !isSavedDocument(value);

/**
 * Shows the document an editor starts with. JSON is there at once; the rules
 * for Markdown are a download of their own. `done` gets the error, if any.
 */
export function openDocument(
  editor: LexicalEditor,
  value: SerializedEditorState | string,
  done: (error?: unknown) => void
): (() => void) | undefined {
  if (!isMarkdown(value)) {
    try {
      applyInitialState(editor, value);
      done();
    } catch (error) {
      done(error);
    }
    return;
  }
  let isStopped = false;
  const open = async () => {
    const { $read } = await markdownAccess(editor);
    if (isStopped) return;
    // `onEditorReady={(editor) => editor.focus()}` came too early to work.
    const wantsFocus = editor.read($getSelection) !== null;
    editor.update(() => $read(value), {
      discrete: true,
      tag: [SEED_TAG, INITIAL_STATE_TAG],
    });
    if (wantsFocus) focusOnceEditable(editor);
    done();
  };
  open().catch((error) => {
    if (!isStopped) done(error);
  });
  return () => {
    isStopped = true;
  };
}

/** React makes the text editable a moment after Lexical does. */
function focusOnceEditable(editor: LexicalEditor) {
  const stop = editor.registerEditableListener((editable) => {
    if (!editable) return;
    stop();
    let frames = 0;
    const focus = () => {
      const root = editor.getRootElement();
      if (root?.isContentEditable) {
        editor.focus();
        return;
      }
      if (++frames < 12) requestAnimationFrame(focus);
    };
    requestAnimationFrame(focus);
  });
}
