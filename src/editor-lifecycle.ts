import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useContext, useEffect, useRef } from 'react';
import { registerDocumentChanges } from './editor-changes.ts';
import type { EditorProps } from './editor-config.ts';
import { applyDefaultValue, applySeed } from './editor-history.ts';
import { registerEmbedPaste } from './embed.ts';
import { InsertOptions } from './insert-options.ts';
import { checkStyles, reportBrokenDocument } from './style-check.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLatest } from './use-latest.ts';

type EditorLifecycleOptions = {
  defaultValue?: SerializedEditorState | string | null;
  loadError: boolean;
  onChange?: EditorProps['onChange'];
  onEditorReady?: (editor: LexicalEditor) => void;
  readOnly: boolean;
  seed?: () => void;
  setLoadError: (failed: boolean) => void;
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
  defaultValue,
  loadError,
  onChange,
  onEditorReady,
  readOnly,
  seed,
  setLoadError,
}: EditorLifecycleOptions) {
  const editor = useEditorComposer();
  const onEditorReadyRef = useLatest(onEditorReady);
  useEffect(() => {
    onEditorReadyRef.current?.(editor);
    return checkStyles();
  }, [editor]);

  useEditorEditability(editor, !readOnly && !loadError);

  const hasDefault = defaultValue != null && defaultValue !== '';
  const seeded = useRef(false);
  useEffect(() => {
    if (hasDefault || !seed || seeded.current) return;
    seeded.current = true;
    applySeed(editor, seed);
  }, [editor, hasDefault, seed]);

  const defaultValueRef = useRef(defaultValue);
  useEffect(() => {
    const value = defaultValueRef.current;
    if (value == null || value === '') return;
    try {
      applyDefaultValue(editor, value);
    } catch (error) {
      setLoadError(true);
      reportBrokenDocument(error);
    }
  }, [editor, setLoadError]);

  const onChangeRef = useLatest(onChange);
  useEffect(
    () => registerDocumentChanges(editor, () => onChangeRef.current),
    [editor]
  );
}
