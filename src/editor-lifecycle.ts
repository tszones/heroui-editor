import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useContext, useEffect, useRef } from 'react';
import {
  applyInitialState,
  applySeed,
  isInitializationUpdate,
} from './editor-history.ts';
import { registerEmbedPaste } from './embed.ts';
import { InsertOptions } from './insert-options.ts';
import { useLatest } from './use-latest.ts';

type EditorLifecycleOptions = {
  hasInitialState: boolean;
  initialState?: SerializedEditorState | string | null;
  loadError: string | null;
  loadErrorMessage: string;
  onChange?: (state: SerializedEditorState) => void;
  onEditorReady?: (editor: LexicalEditor) => void;
  readOnly: boolean;
  seed?: () => void;
  setLoadError: (message: string | null) => void;
};

function useEditorEditability(editor: LexicalEditor, editable: boolean) {
  const { embeds } = useContext(InsertOptions);
  useEffect(() => {
    editor.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    if (editable && embeds) return registerEmbedPaste(editor);
  }, [editor, editable, embeds]);
}

/** Bridges the imperative Lexical editor to React props. */
export function useEditorLifecycle({
  hasInitialState,
  initialState,
  loadError,
  loadErrorMessage,
  onChange,
  onEditorReady,
  readOnly,
  seed,
  setLoadError,
}: EditorLifecycleOptions) {
  const [editor] = useLexicalComposerContext();
  const onEditorReadyRef = useLatest(onEditorReady);
  useEffect(() => {
    onEditorReadyRef.current?.(editor);
  }, [editor]);

  useEditorEditability(editor, !readOnly && loadError === null);

  const seeded = useRef(false);
  useEffect(() => {
    if (hasInitialState || !seed || seeded.current) return;
    seeded.current = true;
    applySeed(editor, seed);
  }, [editor, hasInitialState, seed]);

  const initialStateRef = useRef(initialState);
  useEffect(() => {
    const value = initialStateRef.current;
    if (value == null || value === '') return;
    try {
      applyInitialState(editor, value);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : loadErrorMessage);
    }
  }, [editor, loadErrorMessage, setLoadError]);

  const onChangeRef = useLatest(onChange);
  useEffect(
    () =>
      editor.registerUpdateListener(
        ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
          if (isInitializationUpdate(tags)) return;
          if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
          onChangeRef.current?.(editorState.toJSON());
        }
      ),
    [editor]
  );
}
