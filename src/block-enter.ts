import {
  $getEditor,
  COMMAND_PRIORITY_HIGH,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
} from 'lexical';

const entering = new WeakSet<LexicalEditor>();

/** Tells the Markdown rules whether Enter or a space made them run. */
export function registerEnterWatch(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_ENTER_COMMAND,
    () => {
      entering.add(editor);
      queueMicrotask(() => entering.delete(editor));
      return false;
    },
    COMMAND_PRIORITY_HIGH
  );
}

export const $isEntering = (): boolean => entering.has($getEditor());
