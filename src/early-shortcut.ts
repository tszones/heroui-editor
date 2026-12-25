import {
  type EditorState,
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';

export interface EarlyShortcut {
  event: KeyboardEvent;
  state: EditorState;
}

/**
 * Keeps the last shortcut for a kind of block, such as Control+Alt+2, until its
 * code arrives. It takes effect while the caret is still in that block.
 */
export function watchEarlyShortcut(editor: LexicalEditor) {
  let held: EarlyShortcut | undefined;
  const stop = editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      if ((event.ctrlKey || event.metaKey) && (event.altKey || event.shiftKey))
        held = { event, state: editor.getEditorState() };
      return false;
    },
    COMMAND_PRIORITY_LOW
  );
  return () => {
    stop();
    const last = held;
    held = undefined;
    return last;
  };
}
