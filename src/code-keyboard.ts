import { $isCodeNode } from '@lexical/code';
import { $findMatchingParent } from '@lexical/utils';
import { $getSelection, $isRangeSelection, type LexicalEditor } from 'lexical';

const $inCode = () => {
  const selection = $getSelection();
  return (
    $isRangeSelection(selection) &&
    $findMatchingParent(selection.anchor.getNode(), $isCodeNode) !== null
  );
};

/** Keeps the keyboard of a phone from starting a line of code with a capital. */
export function registerCodeKeyboard(editor: LexicalEditor): () => void {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const usual = root.getAttribute('autocapitalize');
    let inCode = false;
    const set = (next: boolean) => {
      if (next === inCode) return;
      inCode = next;
      if (next) root.setAttribute('autocapitalize', 'none');
      else if (usual === null) root.removeAttribute('autocapitalize');
      else root.setAttribute('autocapitalize', usual);
    };
    set(editor.getEditorState().read($inCode));
    const stop = editor.registerUpdateListener(({ editorState }) =>
      set(editorState.read($inCode))
    );
    return () => {
      stop();
      set(false);
    };
  });
}
