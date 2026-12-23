import {
  $getRoot,
  $getSelection,
  type LexicalEditor,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';

/**
 * A toolbar can be pressed before anyone has clicked into the text. The command
 * then starts at the beginning of the document instead of doing nothing.
 */
export function ensureSelection(editor: LexicalEditor): void {
  if (editor.getEditorState().read($getSelection)) return;
  editor.update(
    () => {
      if (!$getSelection()) $getRoot().selectStart();
    },
    { tag: SKIP_SCROLL_INTO_VIEW_TAG }
  );
}
