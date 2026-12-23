import { $getSelection, $isNodeSelection, type LexicalEditor } from 'lexical';

/**
 * With a block selected the browser still draws a caret, at the start of the
 * text when the editor has just received focus.
 */
export function registerHiddenCaret(editor: LexicalEditor) {
  return editor.registerUpdateListener(({ editorState }) => {
    const root = editor.getRootElement();
    if (!root) return;
    const block = editorState.read(() => $isNodeSelection($getSelection()));
    const color = block ? 'transparent' : '';
    if (root.style.caretColor !== color) root.style.caretColor = color;
  });
}
