import {
  BEFORE_INPUT_COMMAND,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  PASTE_COMMAND,
} from 'lexical';

/**
 * On-screen keyboards have a clipboard of their own and hand its text over as
 * typing. Chrome writes several lines in several steps, of which Lexical reads
 * only the first, so the rest is lost. Several lines at once are a paste.
 */
export function registerKeyboardPaste(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    BEFORE_INPUT_COMMAND,
    (event) => {
      const { data, inputType } = event;
      if (inputType !== 'insertText' || !data || !/[^\r\n]/.test(data))
        return false;
      if (!/[\r\n]/.test(data) || editor.isComposing()) return false;
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', data);
      event.preventDefault();
      return editor.dispatchCommand(
        PASTE_COMMAND,
        new ClipboardEvent('paste', { clipboardData, cancelable: true })
      );
    },
    COMMAND_PRIORITY_LOW
  );
}
