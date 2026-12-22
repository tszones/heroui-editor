import {
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_HIGH,
  INSERT_PARAGRAPH_COMMAND,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { isComposingKey } from './ime.ts';
import { isTouchScreen } from './platform.ts';

/**
 * `enter` is for chat: Enter sends, Shift+Enter starts a new line. `mod-enter`
 * is for longer text: Enter starts a new line, Ctrl or ⌘ with Enter sends.
 */
export type SendShortcut = 'enter' | 'mod-enter';

/** Enter belongs to the code until somebody leaves the block. */
function $isWritingCode(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return false;
  const node = selection.anchor.getNode();
  return [node, ...node.getParents()].some((at) => at.getType() === 'code');
}

/**
 * Open menus run first and use Enter to pick. The Enter that ends a word in a
 * Chinese or Japanese input method never sends, and neither does the one of a
 * phone keyboard, which has no other way to start a new line.
 */
export function registerSendKey(
  editor: LexicalEditor,
  shortcut: () => SendShortcut,
  send: () => void
): () => void {
  // Commands run inside an update; the message is what is left after it.
  const sendNext = () => queueMicrotask(send);
  return editor.registerCommand(
    KEY_ENTER_COMMAND,
    (event) => {
      if (!event) return false;
      // The input method has used this key already.
      if (event.isComposing || isComposingKey(event)) return true;
      const wantsLine = event.shiftKey || event.altKey;
      if ((event.metaKey || event.ctrlKey) && !wantsLine) {
        event.preventDefault();
        sendNext();
        return true;
      }
      if (shortcut() === 'mod-enter' || isTouchScreen() || $isWritingCode())
        return false;
      event.preventDefault();
      // A paragraph, not a line break: `- ` starts a list there, and inside a
      // list it is the next item.
      if (wantsLine)
        editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined);
      else sendNext();
      return true;
    },
    COMMAND_PRIORITY_HIGH
  );
}
