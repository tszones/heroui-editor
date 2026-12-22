import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useContext, useEffect, useRef } from 'react';
import { registerDocumentChanges } from './editor-changes.ts';
import type { EditorProps } from './editor-config.ts';
import { applyInitialState, applySeed } from './editor-history.ts';
import { InsertOptions } from './insert-options.ts';
import { checkStyles } from './style-check.ts';
import { useLatest } from './use-latest.ts';

type EditorLifecycleOptions = {
  hasInitialState: boolean;
  initialState?: SerializedEditorState | string | null;
  loadError: string | null;
  loadErrorMessage: string;
  onChange?: EditorProps['onChange'];
  onChangeDetails?: EditorProps['onChangeDetails'];
  onEditorReady?: (editor: LexicalEditor) => void;
  readOnly: boolean;
  seed?: () => void;
  setLoaded: (loaded: boolean) => void;
  setLoadError: (message: string | null) => void;
};

// Embeds arrive through the context: not every editor has them.
function useEditorEditability(editor: LexicalEditor, editable: boolean) {
  const { registerEmbeds } = useContext(InsertOptions);
  useEffect(() => {
    editor.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    if (editable) return registerEmbeds?.(editor);
  }, [editor, editable, registerEmbeds]);
}

/** Bridges the imperative Lexical editor to React props. */
export function useEditorLifecycle({
  hasInitialState,
  initialState,
  loadError,
  loadErrorMessage,
  onChange,
  onChangeDetails,
  onEditorReady,
  readOnly,
  seed,
  setLoaded,
  setLoadError,
}: EditorLifecycleOptions) {
  const [editor] = useLexicalComposerContext();
  const onEditorReadyRef = useLatest(onEditorReady);
  useEffect(() => {
    onEditorReadyRef.current?.(editor);
    return checkStyles();
  }, [editor]);

  useEditorEditability(editor, !readOnly && loadError === null);

  const seeded = useRef(false);
  useEffect(() => {
    if (hasInitialState || !seed || seeded.current) return;
    seeded.current = true;
    applySeed(editor, seed);
    setLoaded(true);
  }, [editor, hasInitialState, seed, setLoaded]);

  const initialStateRef = useRef(initialState);
  useEffect(() => {
    const value = initialStateRef.current;
    if (value == null || value === '') return;
    try {
      applyInitialState(editor, value);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : loadErrorMessage);
    }
    setLoaded(true);
  }, [editor, loadErrorMessage, setLoaded, setLoadError]);

  const callbacksRef = useLatest({ onChange, onChangeDetails });
  useEffect(
    () => registerDocumentChanges(editor, () => callbacksRef.current),
    [editor]
  );
}
