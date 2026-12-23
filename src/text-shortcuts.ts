import {
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  REDO_COMMAND,
} from 'lexical';
import { isShortcut } from './shortcuts.tsx';

const formats = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'code',
] as const;

/**
 * Registers the inline-format shortcuts the toolbar advertises. Lexical's
 * rich-text extension no longer binds these itself, so the editor owns them.
 */
export function registerTextShortcuts(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      // Lexical has the other keys for this. On an Arabic keyboard Shift and Z
      // type a sign, which it takes for another shortcut.
      if (event.key === '~' && isShortcut('redo', event)) {
        event.preventDefault();
        return editor.dispatchCommand(REDO_COMMAND, undefined);
      }
      const format = formats.find((id) => isShortcut(id, event));
      if (!format) return false;
      event.preventDefault();
      editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
