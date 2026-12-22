import {
  $getSelection,
  $setSelection,
  type LexicalEditor,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

/** Put the caret back in the document without moving the selection or page. */
export function returnToEditor(editor: LexicalEditor): void {
  const root = editor.getRootElement();
  // Focus may put the browser's caret at the start, and Lexical would read that.
  const kept =
    root && document.activeElement !== root
      ? editor.read(() => $getSelection()?.clone() ?? null)
      : null;
  root?.focus({ preventScroll: true });
  editor.update(
    () => {
      const selection = kept ?? $getSelection();
      if (selection) $setSelection(selection.clone());
    },
    { tag: SKIP_SCROLL_INTO_VIEW_TAG }
  );
}
