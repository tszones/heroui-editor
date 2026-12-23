import {
  $getRoot,
  type EditorState,
  type LexicalEditor,
  type SerializedEditorState,
} from 'lexical';
import { readDocumentStats } from './document-stats.ts';
import type { EditorChangeDetails, EditorProps } from './editor-config.ts';
import { isInitializationUpdate } from './editor-history.ts';

/** Writes what `toJSON` writes in less time. Comes with the first table. */
export const quickExports = new WeakMap<
  LexicalEditor,
  (editorState: EditorState) => SerializedEditorState
>();

/** Counting a long document takes time, so nothing runs until it is read. */
function changeDetails(
  editorState: EditorState,
  state: SerializedEditorState
): EditorChangeDetails {
  return {
    state,
    get text() {
      return editorState.read(() => $getRoot().getTextContent());
    },
    get isEmpty() {
      return readDocumentStats(editorState).isEmpty;
    },
    get words() {
      return readDocumentStats(editorState).words;
    },
    get characters() {
      return readDocumentStats(editorState).characters;
    },
    get wordCount() {
      return this.words;
    },
    get characterCount() {
      return this.characters;
    },
  };
}

/** Calls back for changes to the content, not for a moved selection. */
export function registerDocumentChanges(
  editor: LexicalEditor,
  getOnChange: () => EditorProps['onChange']
): () => void {
  return editor.registerUpdateListener(
    ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
      if (isInitializationUpdate(tags)) return;
      if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
      const onChange = getOnChange();
      if (!onChange) return;
      const state =
        quickExports.get(editor)?.(editorState) ?? editorState.toJSON();
      onChange(state, changeDetails(editorState, state));
    }
  );
}
