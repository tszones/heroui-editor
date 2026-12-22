import { $getRoot, type LexicalEditor } from 'lexical';
import { readDocumentStats } from './document-stats.ts';
import type { EditorProps } from './editor-config.ts';
import { isInitializationUpdate } from './editor-history.ts';
import { $isEmptyDocument } from './empty-document.ts';

type ChangeCallbacks = Pick<EditorProps, 'onChange' | 'onChangeDetails'>;

/** Share the existing content-change filter, without work for absent callbacks. */
export function registerDocumentChanges(
  editor: LexicalEditor,
  getCallbacks: () => ChangeCallbacks
): () => void {
  return editor.registerUpdateListener(
    ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
      if (isInitializationUpdate(tags)) return;
      if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
      const { onChange, onChangeDetails } = getCallbacks();
      if (!onChange && !onChangeDetails) return;
      const state = editorState.toJSON();
      onChange?.(state);
      if (!onChangeDetails) return;
      const { words, characters } = readDocumentStats(editorState);
      const { text, isEmpty } = editorState.read(() => ({
        text: $getRoot().getTextContent(),
        isEmpty: $isEmptyDocument(),
      }));
      onChangeDetails({
        state,
        text,
        isEmpty,
        characterCount: characters,
        wordCount: words,
      });
    }
  );
}
