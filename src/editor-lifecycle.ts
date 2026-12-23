import type { LexicalEditor, SerializedEditorState } from 'lexical';
import {
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { registerDocumentChanges } from './editor-changes.ts';
import type { EditorProps } from './editor-config.ts';
import { applySeed } from './editor-history.ts';
import { placeCheck, ValueCheck } from './host-check.ts';
import { InsertOptions } from './insert-options.ts';
import { isMarkdown, openDocument } from './open-document.ts';
import { checkRebuilt, type OpenedEditor } from './rebuilt-check.ts';
import { checkStyles, reportBrokenDocument } from './style-check.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLatest } from './use-latest.ts';

type EditorLifecycleOptions = {
  defaultValue?: SerializedEditorState | string | null;
  isLoaded: boolean;
  loadError: boolean;
  onChange?: EditorProps['onChange'];
  onEditorReady?: (editor: LexicalEditor) => void;
  /** Kept outside the composer, which draws its children anew for a new editor. */
  opened: RefObject<OpenedEditor>;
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

/** Lexical does not take a document without a single block. */
function writtenIn(editor: LexicalEditor): SerializedEditorState | null {
  const state = editor.getEditorState();
  return state.isEmpty() ? null : state.toJSON();
}

/** Bridges the imperative Lexical editor to React props. */
export function useEditorLifecycle({
  defaultValue,
  isLoaded,
  loadError,
  onChange,
  onEditorReady,
  opened,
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
    // A later editor gets the text of the one before it, below.
    const { editor: before } = opened.current;
    if (!before || before === editor) applySeed(editor, seed);
    setLoaded(true);
  }, [editor, hasDefault, opened, seed, setLoaded]);

  const [check] = useState(() => new ValueCheck(defaultValue));
  useEffect(
    () => check.given(defaultValue, !onChange || isMarkdown(defaultValue)),
    [check, defaultValue, onChange]
  );

  const defaultValueRef = useRef(defaultValue);
  // Other nodes or blocks make a new editor. It goes on with what is written,
  // not with what the document was at first.
  useEffect(() => {
    const { editor: last, before } = opened.current;
    if (last === editor) return;
    const done = (error?: unknown) => {
      setLoadError(error !== undefined);
      if (error !== undefined) return reportBrokenDocument(error);
      opened.current = { editor, before: last ? before + 1 : 0 };
      checkRebuilt(opened.current);
      setLoaded(true);
    };
    const value = last ? writtenIn(last) : defaultValueRef.current;
    if (value) return openDocument(editor, value, done);
    done();
  }, [editor, opened, setLoaded, setLoadError]);

  const onChangeRef = useLatest(onChange);
  useEffect(
    () =>
      registerDocumentChanges(editor, () => {
        const change = onChangeRef.current;
        if (!change) return;
        return (state, details) => {
          check.wrote(state);
          change(state, details);
        };
      }),
    [editor, check]
  );
}

/**
 * Lexical ends its editor when React hides it, in an `Activity` and, in Strict
 * Mode, below a `Suspense`, and shows the same one again: undo, Enter and all
 * shortcuts are dead. The number changes then, for a new editor that has the
 * text of the last.
 */
export function useEditorLife(opened: RefObject<OpenedEditor>): number {
  const [life, setLife] = useState(0);
  const ended = useRef(false);
  useLayoutEffect(() => {
    placeCheck.opened();
    return () => placeCheck.left(opened.current.editor);
  }, [opened]);
  useEffect(() => {
    if (ended.current) {
      ended.current = false;
      // Nothing the app does wrong, so it does not count.
      opened.current.before -= 1;
      setLife((count) => count + 1);
    }
    // The composer spares an editor that Strict Mode starts twice in a row.
    let isStarted = false;
    queueMicrotask(() => {
      isStarted = true;
    });
    return () => {
      ended.current = isStarted;
    };
  }, [opened]);
  return life;
}
