import {
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { getEditorControlSnapshot } from './editor-control-store.ts';
import { isFormatAllowed } from './format-access.ts';
import { openLink, SHOW_LINK_FIELD_COMMAND } from './link-command.ts';
import { isShortcut } from './shortcuts.tsx';

/** Ctrl+K or Command K. The browser keeps the keys when nothing opens. */
export function registerLinkShortcut(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      if (!isShortcut('link', event) || !editor.isEditable()) return false;
      if (!isFormatAllowed(editor, 'link')) return false;
      if (getEditorControlSnapshot(editor).selection.kind !== 'text')
        return false;
      const isOpen =
        openLink(editor) ||
        editor.dispatchCommand(SHOW_LINK_FIELD_COMMAND, undefined);
      if (isOpen) event.preventDefault();
      return isOpen;
    },
    COMMAND_PRIORITY_LOW
  );
}
