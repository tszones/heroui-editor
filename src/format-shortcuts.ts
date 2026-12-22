import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type TextFormatType,
} from 'lexical';
import { registerAndroidDelete } from './android-delete.ts';
import { registerBlockShortcuts } from './block-shortcuts.ts';
import { registerCaretInView } from './caret-in-view.ts';
import { registerComposedEnter } from './composed-enter.ts';
import { registerIosDelete } from './ios-delete.ts';
import { registerKeyboardPaste } from './keyboard-paste.ts';
import { registerTableFormat } from './table-format.ts';

interface FormatShortcut {
  key: string;
  shift: boolean;
  format: TextFormatType;
}

const shortcuts: FormatShortcut[] = [
  { key: 'b', shift: false, format: 'bold' },
  { key: 'i', shift: false, format: 'italic' },
  { key: 'u', shift: false, format: 'underline' },
  { key: 's', shift: true, format: 'strikethrough' },
  { key: 'e', shift: false, format: 'code' },
];

/**
 * Registers the inline-format shortcuts the toolbar advertises. Lexical's
 * rich-text extension no longer binds these itself, so the editor owns them.
 */
export function registerFormatShortcuts(editor: LexicalEditor): () => void {
  const unregister = editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      const modifier = event.metaKey || event.ctrlKey;
      if (!modifier || event.altKey) return false;

      const shortcut = shortcuts.find(
        (candidate) =>
          candidate.key === event.key.toLowerCase() &&
          candidate.shift === event.shiftKey
      );
      if (!shortcut) return false;

      event.preventDefault();
      editor.dispatchCommand(FORMAT_TEXT_COMMAND, shortcut.format);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
  return mergeRegister(
    unregister,
    registerBlockShortcuts(editor),
    registerTableFormat(editor),
    registerIosDelete(editor),
    registerAndroidDelete(editor),
    registerKeyboardPaste(editor),
    registerComposedEnter(editor),
    registerCaretInView(editor)
  );
}
