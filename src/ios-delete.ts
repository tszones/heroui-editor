import {
  $getSelection,
  $isRangeSelection,
  BEFORE_INPUT_COMMAND,
  COMMAND_PRIORITY_LOW,
  DELETE_CHARACTER_COMMAND,
  IS_IOS,
  type LexicalEditor,
} from 'lexical';

/**
 * On iOS Lexical removes selected text without the clean-up it does elsewhere,
 * so select all and delete leaves an empty heading or list item behind. Selected
 * text takes the same path as on a computer. Nothing changes at a plain caret:
 * the Korean ten-key keyboard relies on the range iOS passes along there.
 */
export function registerIosDelete(editor: LexicalEditor): () => void {
  if (!IS_IOS) return () => {};
  return editor.registerCommand(
    BEFORE_INPUT_COMMAND,
    (event) => {
      if (event.inputType !== 'deleteContentBackward') return false;
      if (editor.isComposing()) return false;
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || selection.isCollapsed())
        return false;
      event.preventDefault();
      return editor.dispatchCommand(DELETE_CHARACTER_COMMAND, true);
    },
    COMMAND_PRIORITY_LOW
  );
}
