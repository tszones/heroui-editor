import {
  $getSelection,
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';

const $block = () =>
  $getSelection()?.getNodes()[0]?.getTopLevelElement()?.getKey();

/**
 * Keeps the last shortcut for a kind of block, such as Control+Alt+2, until its
 * code arrives. It takes effect while the caret is still in that block.
 */
export function watchEarlyShortcut(editor: LexicalEditor) {
  let held: KeyboardEvent | null = null;
  let block: string | undefined;
  const stop = editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      if (!event.altKey || !(event.ctrlKey || event.metaKey)) return false;
      held = event;
      block = $block();
      return false;
    },
    COMMAND_PRIORITY_LOW
  );
  const replay = () => {
    const event = held;
    if (!event || !block) return;
    editor.update(() => {
      if ($block() === block) editor.dispatchCommand(KEY_DOWN_COMMAND, event);
    });
  };
  return { stop, replay };
}
