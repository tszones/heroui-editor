import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
} from 'lexical';

/** Chrome can count the caret to the buttons before it, and then ignores keys. */
function placeAgain(caret: Selection | null): void {
  if (!caret?.anchorNode || !caret.focusNode) return;
  const { anchorNode, anchorOffset, focusNode, focusOffset } = caret;
  // Setting the same place again does nothing.
  caret.removeAllRanges();
  caret.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
}

/**
 * A document can start with a block that has buttons before its words. Browsers
 * place no caret there, or a dead one, so Tab would lead into a text that takes
 * no typing and may stay out of sight. A click names its own place.
 */
export function registerTextEntry(editor: LexicalEditor): () => void {
  // Tab inside the text indents a list or goes to the next cell.
  let hasArrived = false;
  const onFocus = () => {
    hasArrived = true;
  };
  const onKeyUp = ({ key, target }: KeyboardEvent) => {
    const root = editor.getRootElement();
    if (!hasArrived || !root || target !== root) return;
    hasArrived = false;
    if (key !== 'Tab' || !editor.isEditable()) return;
    const { _selection: selected } = editor.getEditorState();
    if (selected && !$isRangeSelection(selected)) return;
    placeAgain(root.ownerDocument.getSelection());
    editor.update(() => {
      if (!$getSelection()) $getRoot().selectStart();
    });
  };
  return editor.registerRootListener((root) => {
    root?.addEventListener('focus', onFocus);
    root?.addEventListener('keyup', onKeyUp);
    return () => {
      root?.removeEventListener('focus', onFocus);
      root?.removeEventListener('keyup', onKeyUp);
    };
  });
}
