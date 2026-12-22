import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { registerAndroidDelete } from './android-delete.ts';
import { registerBlockShortcuts } from './block-shortcuts.ts';
import { registerCaretInView } from './caret-in-view.ts';
import { registerComposedEnter } from './composed-enter.ts';
import { registerIosDelete } from './ios-delete.ts';
import { registerKeyboardPaste } from './keyboard-paste.ts';
import { registerLinkShortcut } from './link-field.ts';
import { isShortcut } from './shortcuts.tsx';
import { registerTableFormat } from './table-format.ts';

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
export function registerFormatShortcuts(editor: LexicalEditor): () => void {
  const unregister = editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      const format = formats.find((id) => isShortcut(id, event));
      if (!format) return false;
      event.preventDefault();
      editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
  return mergeRegister(
    unregister,
    registerBlockShortcuts(editor),
    registerLinkShortcut(editor),
    registerTableFormat(editor),
    registerIosDelete(editor),
    registerAndroidDelete(editor),
    registerKeyboardPaste(editor),
    registerComposedEnter(editor),
    registerCaretInView(editor)
  );
}
