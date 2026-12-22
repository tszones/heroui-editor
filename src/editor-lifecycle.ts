import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useContext, useEffect, useRef } from 'react';
import { registerDocumentChanges } from './editor-changes.ts';
import type { EditorProps } from './editor-config.ts';
import { applySeed } from './editor-history.ts';
import { InsertOptions } from './insert-options.ts';
import { isMarkdown, openDocument } from './open-document.ts';
import { checkStyles, reportBrokenDocument } from './style-check.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLatest } from './use-latest.ts';

type EditorLifecycleOptions = {
  defaultValue?: SerializedEditorState | string | null;
  isLoaded: boolean;
  loadError: boolean;
  onChange?: EditorProps['onChange'];
  onEditorReady?: (editor: LexicalEditor) => void;
  readOnly: boolean;
  seed?: () => void;
  setLoaded: (loaded: boolean) => void;
  setLoadError: (failed: boolean) => void;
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
  defaultValue,
  isLoaded,
  loadError,
  onChange,
  onEditorReady,
  readOnly,
  seed,
  setLoaded,
  setLoadError,
}: EditorLifecycleOptions) {
  const editor = useEditorComposer();
  const onEditorReadyRef = useLatest(onEditorReady);
  useEffect(() => {
    onEditorReadyRef.current?.(editor);
    return checkStyles();
  }, [editor]);

  // What somebody typed before the text arrives would be replaced by it.
  const isWaiting = !isLoaded && isMarkdown(defaultValue);
  useEditorEditability(editor, !readOnly && !loadError && !isWaiting);

  const hasDefault = defaultValue != null && defaultValue !== '';
  const seeded = useRef(false);
  useEffect(() => {
    if (hasDefault || !seed || seeded.current) return;
    seeded.current = true;
    applySeed(editor, seed);
    setLoaded(true);
  }, [editor, hasDefault, seed, setLoaded]);

  const defaultValueRef = useRef(defaultValue);
  useEffect(() => {
    const value = defaultValueRef.current;
    if (value == null || value === '') return;
    return openDocument(editor, value, (error) => {
      if (error === undefined) return setLoaded(true);
      setLoadError(true);
      reportBrokenDocument(error);
    });
  }, [editor, setLoaded, setLoadError]);

  const onChangeRef = useLatest(onChange);
  useEffect(
    () => registerDocumentChanges(editor, () => onChangeRef.current),
    [editor]
  );
}
